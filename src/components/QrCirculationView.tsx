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
  initialLoanType?: LoanType;
  qrFocusNonce?: number;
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
  initialLoanType = 'take_home',
  qrFocusNonce = 0,
  onBorrowOrRead,
  onReturnQr,
  onOpenRegistration,
}) => {
  const [mode, setMode] = useState<'borrow' | 'return'>('borrow');
  const [loanType, setLoanType] = useState<LoanType>(initialLoanType);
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
  const scanTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setMode('borrow');
    setLoanType(initialLoanType);
    setFeedback(null);
  }, [initialLoanType, qrFocusNonce]);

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
    if (scanTimerRef.current !== null) {
      window.clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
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
      scanTimerRef.current = window.setInterval(async () => {
        if (!videoRef.current || !streamRef.current) {
          stopCamera();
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl text-[#242B24] tracking-tight">
            Sirkulasi QR Code Mandiri
          </h2>
          <p className="text-sm text-[#596459] mt-1">
            Scan QR buku untuk baca di tempat, pinjam bawa pulang, atau kembalikan koleksi dalam hitungan detik.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-[#EFECE2] rounded-xl shrink-0">
          <button
            type="button"
            onClick={() => {
              setMode('borrow');
              setFeedback(null);
            }}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              mode === 'borrow'
                ? 'bg-[#4E6A54] text-white shadow-sm'
                : 'text-[#596459] hover:text-[#242B24]'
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
                ? 'bg-[#4E6A54] text-white shadow-sm'
                : 'text-[#596459] hover:text-[#242B24]'
            }`}
          >
            Kembalikan Buku ({activeLoans.length})
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-[#FDFBF7] border border-[#DFD9CC] rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between pb-4 border-b border-[#E6E0D3]">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#EEF3ED] text-[#4E6A54] flex items-center justify-center">
                <ScanLine className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#242B24]">
                  Pemindai QR {mode === 'borrow' ? 'Koleksi Buku' : 'Tiket / Buku'}
                </p>
                <p className="text-xs text-[#596459]">
                  Aktifkan kamera atau pilih kode QR cepat di sebelah kanan
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={cameraActive ? stopCamera : startCameraScan}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap ${
                cameraActive
                  ? 'border-[#ECCBC6] bg-[#FDF2F0] text-[#B94A3E]'
                  : 'border-[#D7D2C3] bg-[#FBF8F1] text-[#242B24] hover:bg-[#F2EFE5]'
              }`}
            >
              <Camera className="w-4 h-4" />
              {cameraActive ? 'Matikan Kamera' : 'Buka Kamera QR'}
            </button>
          </div>

          {cameraActive && (
            <div className="rounded-xl overflow-hidden bg-[#242B24] border border-[#DFD9CC] relative">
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
            <p className="text-xs text-[#434D43] bg-[#F4EFE4] border border-[#E2DCCE] rounded-xl px-3.5 py-2.5">
              {cameraNotice}
            </p>
          )}

          {mode === 'borrow' ? (
            <form onSubmit={handleBorrowSubmit} className="space-y-5">
              <div>
                <label className="block text-xs font-semibold text-[#374438] mb-2">
                  Pilih Tipe Layanan
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setLoanType('read_onsite')}
                    className={`p-3.5 rounded-xl border text-left transition-colors ${
                      loanType === 'read_onsite'
                        ? 'border-[#B88D48] bg-[#FAF4E4]'
                        : 'border-[#DFD9CC] hover:bg-[#F4EFE4]'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-semibold text-sm text-[#242B24]">
                      <BookOpen className="w-4 h-4 text-[#B88D48]" />
                      Baca di Tempat
                    </div>
                    <p className="text-xs text-[#596459] mt-1">
                      Durasi 4 jam di area baca. Stok rak otomatis diperbarui real-time.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setLoanType('take_home')}
                    className={`p-3.5 rounded-xl border text-left transition-colors ${
                      loanType === 'take_home'
                        ? 'border-[#4E6A54] bg-[#EEF3ED]'
                        : 'border-[#DFD9CC] hover:bg-[#F4EFE4]'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-semibold text-sm text-[#242B24]">
                      <QrCode className="w-4 h-4 text-[#4E6A54]" />
                      Pinjam Bawa Pulang
                    </div>
                    <p className="text-xs text-[#596459] mt-1">
                      Durasi 7 hari. Pengingat WhatsApp otomatis & denda Rp 2.000/hari.
                    </p>
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="qr-book-input"
                  className="block text-xs font-semibold text-[#374438] mb-1.5"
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
                  className="w-full px-3.5 py-2.5 text-sm font-mono uppercase bg-white border border-[#CFC9BA] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#4E6A54]"
                />
              </div>

              {selectedBook && (
                <div className="flex items-center gap-4 p-3.5 rounded-xl bg-[#F4EFE4] border border-[#E2DCCE]">
                  <VectorBookCover book={selectedBook} size="sm" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-[#242B24] truncate">
                      {selectedBook.title}
                    </p>
                    <p className="text-xs text-[#596459] mt-0.5">
                      {selectedBook.author} · DDC {selectedBook.ddcCode}
                    </p>
                    <p className="text-xs font-medium text-[#4E6A54] mt-1 tabular-nums">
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
                className="w-full py-3 px-5 text-sm font-semibold text-white bg-[#4E6A54] hover:bg-[#3F5744] disabled:opacity-60 rounded-xl transition-colors"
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
                  className="block text-xs font-semibold text-[#374438] mb-1.5"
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
                  className="w-full px-3.5 py-2.5 text-sm font-mono uppercase bg-white border border-[#CFC9BA] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#4E6A54]"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 text-sm font-semibold text-white bg-[#4E6A54] hover:bg-[#3F5744] disabled:opacity-60 rounded-xl transition-colors"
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
                  ? 'bg-[#EEF3ED] border-[#C9D7C8] text-[#242B24]'
                  : 'bg-[#FDF2F0] border-[#ECCBC6] text-[#B94A3E]'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {feedback.kind === 'success' && (
                  <CheckCircle2 className="w-5 h-5 text-[#4E6A54] shrink-0 mt-0.5" />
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

        <div className="lg:col-span-5 bg-[#FDFBF7] border border-[#DFD9CC] rounded-2xl p-6 space-y-4">
          <h3 className="text-sm font-bold text-[#242B24]">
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
                        ? 'border-[#4E6A54] bg-[#EEF3ED]'
                        : 'border-[#DFD9CC] hover:bg-[#F4EFE4]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#242B24] truncate">
                        {book.title}
                      </p>
                      <p className="text-xs text-[#596459] mt-0.5 font-mono tabular-nums">
                        {book.qrCode} · Tersedia {avail}/{book.totalCopies}
                      </p>
                    </div>
                    <QrCodeGraphic value={book.qrCode} size={52} />
                  </button>
                );
              })}
            </div>
          ) : activeLoans.length === 0 ? (
            <p className="text-sm text-[#596459] py-6 text-center">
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
                    className="flex items-center justify-between gap-3 p-3 rounded-xl border border-[#DFD9CC] bg-[#F4EFE4]"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#242B24] truncate">
                        {book.title}
                      </p>
                      <p className="text-xs text-[#596459] font-mono tabular-nums mt-0.5">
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
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-[#4E6A54] hover:bg-[#3F5744] rounded-lg transition-colors whitespace-nowrap shrink-0"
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
