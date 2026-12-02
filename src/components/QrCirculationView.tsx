import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Camera,
  CheckCircle2,
  QrCode,
  RotateCcw,
  ScanLine,
} from 'lucide-react';
import type { Book, Loan, LoanType, Member } from '../shared/types';
import { QrCodeGraphic } from './QrCodeGraphic';
import { VectorBookCover } from './VectorBookCover';

interface QrCirculationViewProps {
  books: Book[];
  loans: Loan[];
  activeMember: Member | null;
  preselectedBookId?: string | null;
  onBorrowOrRead: (bookIdentifier: string, type: LoanType) => Promise<{
    loan: Loan;
    book: Book;
  }>;
  onReturnQr: (ticketOrBookQr: string) => Promise<{ loan: Loan; book: Book }>;
  onOpenRegistration: () => void;
}

export const QrCirculationView: React.FC<QrCirculationViewProps> = ({
  books,
  loans,
  activeMember,
  preselectedBookId,
  onBorrowOrRead,
  onReturnQr,
  onOpenRegistration,
}) => {
  const [mode, setMode] = useState<'borrow' | 'return'>('borrow');
  const [loanType, setLoanType] = useState<LoanType>('take_home');
  const [qrInput, setQrInput] = useState<string>(
    preselectedBookId
      ? books.find((b) => b.id === preselectedBookId)?.qrCode ?? 'RSP-BK-001'
      : 'RSP-BK-002'
  );
  const [returnInput, setReturnInput] = useState<string>('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraNotice, setCameraNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    kind: 'success' | 'error';
    text: string;
    ticketQr?: string;
    fineAmount?: number;
  } | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (preselectedBookId) {
      const found = books.find((b) => b.id === preselectedBookId);
      if (found) {
        setQrInput(found.qrCode);
        setMode('borrow');
      }
    }
  }, [preselectedBookId, books]);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const startCameraScan = async () => {
    setCameraNotice(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraNotice(
          'Browser ini belum mendukung akses kamera. Kamu bisa pilih buku atau ketik kode QR di bawah.'
        );
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 50);

      // Native BarcodeDetector if available
      const BarcodeDetectorCtor = (
        window as unknown as {
          BarcodeDetector?: new (opts: { formats: string[] }) => {
            detect: (el: HTMLVideoElement) => Promise<Array<{ rawValue: string }>>;
          };
        }
      ).BarcodeDetector;

      if (!BarcodeDetectorCtor) {
        setCameraNotice(
          'Kamera aktif. Untuk perangkat tanpa pemindai otomatis bawaan, klik kartu QR buku di samping untuk simulasi scan instan.'
        );
        return;
      }

      const detector = new BarcodeDetectorCtor({ formats: ['qr_code'] });
      const timer = setInterval(async () => {
        if (!videoRef.current || !streamRef.current) {
          clearInterval(timer);
          return;
        }
        try {
          const detected = await detector.detect(videoRef.current);
          if (detected.length > 0 && detected[0].rawValue) {
            const val = detected[0].rawValue.trim();
            if (mode === 'borrow') {
              setQrInput(val);
            } else {
              setReturnInput(val);
            }
            stopCamera();
            clearInterval(timer);
          }
        } catch {
          // ignore frame detection error
        }
      }, 500);
    } catch {
      setCameraNotice(
        'Izin kamera tidak aktif. Gunakan klik instan pada kartu QR buku atau ketik kode QR secara manual.'
      );
    }
  };

  const selectedBook = books.find(
    (b) =>
      b.qrCode.toUpperCase() === qrInput.trim().toUpperCase() ||
      b.id === qrInput.trim()
  );

  const activeLoans = loans.filter((l) => l.status === 'active');

  const handleBorrowSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMember) {
      onOpenRegistration();
      return;
    }
    setFeedback(null);
    setBusy(true);
    try {
      const { loan, book } = await onBorrowOrRead(qrInput, loanType);
      setFeedback({
        kind: 'success',
        text:
          loan.type === 'read_onsite'
            ? `Sesi Baca di Tempat aktif untuk "${book.title}". Ketersediaan rak langsung berkurang secara real-time.`
            : `Peminjaman "${book.title}" berhasil! Pengingat WhatsApp otomatis sudah terjadwal ke +${activeMember.whatsapp}.`,
        ticketQr: loan.ticketQr,
      });
    } catch (err) {
      setFeedback({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Gagal memproses QR.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleReturnSubmit = async (codeToReturn: string) => {
    setFeedback(null);
    setBusy(true);
    try {
      const { loan, book } = await onReturnQr(codeToReturn);
      setFeedback({
        kind: 'success',
        text:
          loan.fineAmount > 0
            ? `"${book.title}" dikembalikan. Sistem mencatat denda keterlambatan Rp ${loan.fineAmount.toLocaleString('id-ID')}.`
            : `"${book.title}" berhasil dikembalikan tepat waktu. Stok buku tersedia kembali secara real-time!`,
        ticketQr: loan.ticketQr,
        fineAmount: loan.fineAmount,
      });
      setReturnInput('');
    } catch (err) {
      setFeedback({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Pengembalian gagal.',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-zinc-900 tracking-tight">
            Sirkulasi QR Code Mandiri
          </h2>
          <p className="text-sm text-zinc-600 mt-1">
            Scan QR buku untuk baca di tempat, pinjam bawa pulang, atau kembalikan koleksi dalam hitungan detik.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-zinc-100 rounded-xl shrink-0">
          <button
            type="button"
            onClick={() => {
              setMode('borrow');
              setFeedback(null);
            }}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              mode === 'borrow'
                ? 'bg-white text-zinc-900 shadow-sm'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            Pinjam / Baca di Tempat
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('return');
              setFeedback(null);
            }}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              mode === 'return'
                ? 'bg-white text-zinc-900 shadow-sm'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            Kembalikan Buku ({activeLoans.length})
          </button>
        </div>
      </div>

      {/* Main Two-Column QR Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Scanner & Action Form */}
        <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-2xl p-6 space-y-5">
          {/* Camera Trigger */}
          <div className="flex items-center justify-between pb-4 border-b border-zinc-200">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <ScanLine className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-zinc-900">
                  Pemindai QR {mode === 'borrow' ? 'Koleksi Buku' : 'Tiket / Buku'}
                </p>
                <p className="text-xs text-zinc-500">
                  Aktifkan kamera atau pilih kode QR cepat di sebelah kanan
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={cameraActive ? stopCamera : startCameraScan}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap ${
                cameraActive
                  ? 'border-red-200 bg-red-50 text-red-700'
                  : 'border-zinc-200 bg-[#FAF9F6] text-zinc-800 hover:bg-zinc-100'
              }`}
            >
              <Camera className="w-4 h-4" />
              {cameraActive ? 'Matikan Kamera' : 'Buka Kamera QR'}
            </button>
          </div>

          {cameraActive && (
            <div className="rounded-xl overflow-hidden bg-zinc-900 border border-zinc-200 relative">
              <video
                ref={videoRef}
                className="w-full h-56 object-cover"
                muted
                playsInline
              />
              <div className="absolute inset-0 border-2 border-dashed border-white/60 m-8 rounded-xl pointer-events-none" />
            </div>
          )}

          {cameraNotice && (
            <p className="text-xs text-zinc-600 bg-[#FAF9F6] border border-zinc-200 rounded-xl px-3.5 py-2.5">
              {cameraNotice}
            </p>
          )}

          {mode === 'borrow' ? (
            <form onSubmit={handleBorrowSubmit} className="space-y-5">
              {/* Loan Type Selector */}
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-2">
                  Pilih Tipe Layanan
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setLoanType('read_onsite')}
                    className={`p-3.5 rounded-xl border text-left transition-colors ${
                      loanType === 'read_onsite'
                        ? 'border-amber-500 bg-amber-50/70'
                        : 'border-zinc-200 hover:bg-zinc-50'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-semibold text-sm text-zinc-900">
                      <BookOpen className="w-4 h-4 text-amber-600" />
                      Baca di Tempat
                    </div>
                    <p className="text-xs text-zinc-600 mt-1">
                      Durasi 4 jam di area baca. Stok rak otomatis diperbarui real-time.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setLoanType('take_home')}
                    className={`p-3.5 rounded-xl border text-left transition-colors ${
                      loanType === 'take_home'
                        ? 'border-indigo-600 bg-indigo-50/70'
                        : 'border-zinc-200 hover:bg-zinc-50'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-semibold text-sm text-zinc-900">
                      <QrCode className="w-4 h-4 text-indigo-600" />
                      Pinjam Bawa Pulang
                    </div>
                    <p className="text-xs text-zinc-600 mt-1">
                      Durasi 7 hari. Pengingat WhatsApp otomatis & denda Rp 2.000/hari.
                    </p>
                  </button>
                </div>
              </div>

              {/* QR Input */}
              <div>
                <label
                  htmlFor="qr-book-input"
                  className="block text-xs font-semibold text-zinc-700 mb-1.5"
                >
                  Kode QR Buku
                </label>
                <input
                  id="qr-book-input"
                  type="text"
                  required
                  value={qrInput}
                  onChange={(e) => setQrInput(e.target.value)}
                  placeholder="Contoh: RSP-BK-002"
                  className="w-full px-3.5 py-2.5 text-sm font-mono uppercase bg-white border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
              </div>

              {/* Selected Book Preview */}
              {selectedBook && (
                <div className="flex items-center gap-4 p-3.5 rounded-xl bg-[#FAF9F6] border border-zinc-200">
                  <VectorBookCover book={selectedBook} size="sm" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-zinc-900 truncate">
                      {selectedBook.title}
                    </p>
                    <p className="text-xs text-zinc-600 mt-0.5">
                      {selectedBook.author} · DDC {selectedBook.ddcCode}
                    </p>
                    <p className="text-xs font-medium text-emerald-700 mt-1 tabular-nums">
                      Tersedia:{' '}
                      {Math.max(
                        0,
                        selectedBook.totalCopies -
                          selectedBook.borrowedCopies -
                          selectedBook.readingOnSiteCopies
                      )}{' '}
                      dari {selectedBook.totalCopies} eksemplar
                    </p>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full py-3 px-5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-xl transition-colors"
              >
                {busy
                  ? 'Memproses Transaksi...'
                  : activeMember
                    ? loanType === 'read_onsite'
                      ? `Konfirmasi Baca di Tempat (${activeMember.name})`
                      : `Konfirmasi Pinjam QR (${activeMember.name})`
                    : 'Daftar Anggota Dulu untuk Meminjam'}
              </button>
            </form>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleReturnSubmit(returnInput);
              }}
              className="space-y-5"
            >
              <div>
                <label
                  htmlFor="qr-return-input"
                  className="block text-xs font-semibold text-zinc-700 mb-1.5"
                >
                  Kode QR Tiket Transaksi atau Kode QR Buku
                </label>
                <input
                  id="qr-return-input"
                  type="text"
                  required
                  value={returnInput}
                  onChange={(e) => setReturnInput(e.target.value)}
                  placeholder="Contoh: RSP-TX-1041 atau RSP-BK-002"
                  className="w-full px-3.5 py-2.5 text-sm font-mono uppercase bg-white border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 rounded-xl transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                {busy ? 'Memverifikasi QR...' : 'Proses Pengembalian via QR'}
              </button>
            </form>
          )}

          {feedback && (
            <div
              className={`p-4 rounded-xl border text-sm ${
                feedback.kind === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-red-50 border-red-200 text-red-800'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {feedback.kind === 'success' && (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                )}
                <div className="space-y-2 flex-1">
                  <p className="font-medium">{feedback.text}</p>
                  {feedback.ticketQr && (
                    <div className="pt-2">
                      <QrCodeGraphic
                        value={feedback.ticketQr}
                        size={96}
                        label={`Tiket ${feedback.ticketQr}`}
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right: Quick QR Cards to Simulate/Scan Immediately */}
        <div className="lg:col-span-5 bg-white border border-zinc-200 rounded-2xl p-6 space-y-4">
          <h3 className="text-sm font-bold text-zinc-900">
            {mode === 'borrow'
              ? 'Kartu QR Koleksi Populer (Klik untuk Scan)'
              : 'Tiket QR Sedang Aktif (Klik untuk Kembalikan)'}
          </h3>

          {mode === 'borrow' ? (
            <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
              {books.slice(0, 6).map((book) => {
                const avail =
                  book.totalCopies -
                  book.borrowedCopies -
                  book.readingOnSiteCopies;
                return (
                  <button
                    key={book.id}
                    type="button"
                    onClick={() => setQrInput(book.qrCode)}
                    className={`w-full flex items-center justify-between gap-3 p-3 rounded-xl border text-left transition-colors ${
                      qrInput.toUpperCase() === book.qrCode
                        ? 'border-indigo-600 bg-indigo-50/50'
                        : 'border-zinc-200 hover:bg-zinc-50'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-zinc-900 truncate">
                        {book.title}
                      </p>
                      <p className="text-xs text-zinc-500 mt-0.5 font-mono tabular-nums">
                        {book.qrCode} · Tersedia {avail}/{book.totalCopies}
                      </p>
                    </div>
                    <QrCodeGraphic value={book.qrCode} size={52} />
                  </button>
                );
              })}
            </div>
          ) : activeLoans.length === 0 ? (
            <p className="text-sm text-zinc-500 py-6 text-center">
              Tidak ada pinjaman aktif saat ini.
            </p>
          ) : (
            <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
              {activeLoans.map((loan) => {
                const book = books.find((b) => b.id === loan.bookId);
                if (!book) return null;
                return (
                  <div
                    key={loan.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl border border-zinc-200 bg-[#FAF9F6]"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-zinc-900 truncate">
                        {book.title}
                      </p>
                      <p className="text-xs text-zinc-500 font-mono tabular-nums mt-0.5">
                        {loan.ticketQr} ·{' '}
                        {loan.type === 'read_onsite'
                          ? 'Baca di Tempat'
                          : 'Bawa Pulang'}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleReturnSubmit(loan.ticketQr)}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
                    >
                      Scan Kembali
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
