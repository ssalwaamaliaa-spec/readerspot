import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  QrCode,
  Sparkles,
  X,
} from 'lucide-react';
import { DDC_CATEGORIES } from '../shared/ddcCatalog';
import type {
  AiRecommendationResponse,
  Book,
  LoanType,
  Member,
} from '../shared/types';
import { QrCodeGraphic } from './QrCodeGraphic';
import { VectorBookCover } from './VectorBookCover';

interface BookDetailModalProps {
  book: Book | null;
  allBooks: Book[];
  activeMember: Member | null;
  onClose: () => void;
  onSelectBook: (book: Book) => void;
  onQuickBorrow: (book: Book, type: LoanType) => Promise<void>;
  onOpenRegistration: () => void;
}

export const BookDetailModal: React.FC<BookDetailModalProps> = ({
  book,
  allBooks,
  activeMember,
  onClose,
  onSelectBook,
  onQuickBorrow,
  onOpenRegistration,
}) => {
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<AiRecommendationResponse | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [borrowLoading, setBorrowLoading] = useState<LoanType | null>(null);
  const [borrowError, setBorrowError] = useState<string | null>(null);
  const [borrowSuccess, setBorrowSuccess] = useState<string | null>(null);

  useEffect(() => {
    setAiResult(null);
    setAiError(null);
    setBorrowError(null);
    setBorrowSuccess(null);
  }, [book?.id]);

  if (!book) return null;

  const available = Math.max(
    0,
    book.totalCopies - book.borrowedCopies - book.readingOnSiteCopies
  );
  const ddcInfo = DDC_CATEGORIES.find((d) => d.code === book.ddcMainClass);

  const handleFetchAi = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/recommendations/ai', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ bookId: book.id }),
      });
      const contentType = res.headers.get('content-type') ?? '';
      if (!contentType.includes('application/json')) {
        throw new Error(
          `Endpoint AI tidak tersedia di mode hosting statis (HTTP ${res.status}). Fitur rekomendasi AI memerlukan server Node dengan GEMINI_API_KEY.`
        );
      }
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Gagal memuat rekomendasi AI (HTTP ${res.status}).`);
      }
      setAiResult(data as AiRecommendationResponse);
    } catch (err) {
      console.error('[readerspot] Gagal memuat rekomendasi AI:', err);
      setAiError(
        err instanceof Error ? err.message : 'Gagal menghubungi layanan AI.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleBorrow = async (type: LoanType) => {
    if (!activeMember) {
      onOpenRegistration();
      return;
    }
    setBorrowError(null);
    setBorrowSuccess(null);
    setBorrowLoading(type);
    try {
      await onQuickBorrow(book, type);
      setBorrowSuccess(
        type === 'read_onsite'
          ? 'Sesi Baca di Tempat aktif! Ketersediaan buku langsung diperbarui.'
          : 'Peminjaman berhasil dicatat! Pengingat WhatsApp otomatis sudah dijadwalkan.'
      );
    } catch (err) {
      setBorrowError(err instanceof Error ? err.message : 'Transaksi gagal.');
    } finally {
      setBorrowLoading(null);
    }
  };

  const resetForBook = (nextBook: Book) => {
    setAiResult(null);
    setAiError(null);
    setBorrowError(null);
    setBorrowSuccess(null);
    onSelectBook(nextBook);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-detail-title"
    >
      <div className="w-full max-w-3xl bg-white border border-zinc-200 rounded-2xl overflow-hidden shadow-xl max-h-[90vh] flex flex-col">
        {/* Top Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-200 shrink-0">
          <div className="flex items-center gap-2 text-xs text-zinc-500 font-medium">
            <span className="font-mono text-zinc-900 font-semibold tabular-nums">
              DDC {book.ddcCode}
            </span>
            <span aria-hidden="true">·</span>
            <span>{ddcInfo?.friendlyName ?? 'Koleksi Umum'}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-colors"
            aria-label="Tutup detail buku"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 overflow-y-auto space-y-8">
          {/* Main Book Info + QR */}
          <div className="flex flex-col md:flex-row gap-6">
            <div className="flex flex-row md:flex-col items-center gap-4 shrink-0">
              <VectorBookCover book={book} size="lg" />
              <div className="flex flex-col items-center">
                <QrCodeGraphic value={book.qrCode} size={108} label={book.qrCode} />
              </div>
            </div>

            <div className="flex-1 min-w-0 space-y-4">
              <div>
                <h2
                  id="book-detail-title"
                  className="text-2xl font-bold text-zinc-900 tracking-tight"
                >
                  {book.title}
                </h2>
                <p className="text-sm text-zinc-600 mt-1">
                  {book.author} · {book.publisher} · {book.year} ·{' '}
                  <span className="tabular-nums">{book.pages} hlm</span>
                </p>
              </div>

              {/* Plain-English DDC explanation */}
              {ddcInfo && (
                <p className="text-xs text-zinc-600 bg-[#FAF9F6] border border-zinc-200 rounded-xl px-3.5 py-2.5">
                  <span className="font-semibold text-zinc-900">
                    Rak {ddcInfo.code} ({ddcInfo.friendlyName}):
                  </span>{' '}
                  {ddcInfo.plainExplanation}
                </p>
              )}

              {/* Synopsis */}
              <div>
                <h3 className="text-xs font-semibold text-zinc-500 mb-1">
                  Sinopsis Singkat
                </h3>
                <p className="font-serif text-[15px] leading-relaxed text-zinc-800">
                  {book.synopsis}
                </p>
              </div>

              {/* Real-time Availability Breakdown */}
              <div className="grid grid-cols-3 gap-3 pt-2 border-t border-zinc-200">
                <div>
                  <p className="text-xs text-zinc-500">Tersedia di Rak</p>
                  <p
                    className={`text-xl font-bold font-mono tabular-nums mt-0.5 ${
                      available > 0 ? 'text-emerald-600' : 'text-red-600'
                    }`}
                  >
                    {available} / {book.totalCopies}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500">Baca di Tempat</p>
                  <p className="text-xl font-bold font-mono tabular-nums text-indigo-600 mt-0.5">
                    {book.readingOnSiteCopies}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500">Dipinjam Pulang</p>
                  <p className="text-xl font-bold font-mono tabular-nums text-amber-600 mt-0.5">
                    {book.borrowedCopies}
                  </p>
                </div>
              </div>

              {borrowError && (
                <p className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {borrowError}
                </p>
              )}
              {borrowSuccess && (
                <p className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                  {borrowSuccess}
                </p>
              )}

              {/* Borrow / Read On-site Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  disabled={available <= 0 || borrowLoading !== null}
                  onClick={() => handleBorrow('read_onsite')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-zinc-900 bg-amber-100 hover:bg-amber-200 disabled:opacity-50 rounded-xl transition-colors whitespace-nowrap"
                >
                  <BookOpen className="w-4 h-4" />
                  {borrowLoading === 'read_onsite'
                    ? 'Memproses...'
                    : 'Baca di Tempat (4 Jam)'}
                </button>
                <button
                  type="button"
                  disabled={available <= 0 || borrowLoading !== null}
                  onClick={() => handleBorrow('take_home')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-xl transition-colors whitespace-nowrap"
                >
                  <QrCode className="w-4 h-4" />
                  {borrowLoading === 'take_home'
                    ? 'Memproses...'
                    : 'Pinjam Bawa Pulang (7 Hari)'}
                </button>
              </div>
            </div>
          </div>

          {/* AI Similar Books Section */}
          <div className="pt-6 border-t border-zinc-200 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-zinc-900">
                  Rekomendasi Bacaan Serupa dengan AI
                </h3>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Temukan alternatif buku lain di katalog readerspot dengan tema atau gaya senada
                </p>
              </div>
              <button
                type="button"
                onClick={handleFetchAi}
                disabled={aiLoading}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#FF6B4A] hover:bg-[#f05836] disabled:opacity-60 rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {aiLoading
                  ? 'Menganalisis Buku...'
                  : aiResult
                    ? 'Perbarui Rekomendasi AI'
                    : 'Cari Buku Serupa (AI)'}
              </button>
            </div>

            {aiError && (
              <div className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl p-3.5">
                {aiError}
              </div>
            )}

            {aiLoading && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-32 rounded-xl border border-zinc-200 bg-zinc-50 animate-pulse p-4"
                  />
                ))}
              </div>
            )}

            {aiResult && !aiLoading && (
              <div className="space-y-4">
                <p className="text-sm text-zinc-700 bg-[#FAF9F6] border border-zinc-200 rounded-xl p-3.5">
                  {aiResult.summaryReason}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {aiResult.catalogMatches.map((match) => {
                    const matchedBook = allBooks.find((b) => b.id === match.bookId);
                    if (!matchedBook) return null;
                    const avail =
                      matchedBook.totalCopies -
                      matchedBook.borrowedCopies -
                      matchedBook.readingOnSiteCopies;

                    return (
                      <button
                        key={matchedBook.id}
                        type="button"
                        onClick={() => resetForBook(matchedBook)}
                        className="text-left p-4 rounded-xl border border-zinc-200 hover:border-indigo-400 bg-white transition-colors flex flex-col justify-between gap-3"
                      >
                        <div>
                          <div className="text-[11px] font-semibold text-indigo-600">
                            {match.matchLabel} · DDC {matchedBook.ddcCode}
                          </div>
                          <h4 className="text-sm font-bold text-zinc-900 mt-1">
                            {matchedBook.title}
                          </h4>
                          <p className="text-xs text-zinc-500 mt-0.5">
                            {matchedBook.author}
                          </p>
                          <p className="text-xs text-zinc-600 mt-2 leading-relaxed">
                            {match.similarityReason}
                          </p>
                        </div>
                        <div className="flex items-center justify-between text-xs font-medium pt-2 border-t border-zinc-100">
                          <span
                            className={
                              avail > 0 ? 'text-emerald-600' : 'text-red-600'
                            }
                          >
                            {avail > 0 ? `${avail} tersedia` : 'Sedang habis'}
                          </span>
                          <span className="inline-flex items-center gap-1 text-indigo-600">
                            Lihat <ArrowRight className="w-3 h-3" />
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {aiResult.furtherReadingIdeas.length > 0 && (
                  <div className="pt-2">
                    <h4 className="text-xs font-semibold text-zinc-500 mb-2">
                      Referensi Tambahan Pilihan AI
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {aiResult.furtherReadingIdeas.map((idea, idx) => (
                        <div
                          key={idx}
                          className="p-3.5 rounded-xl border border-zinc-200 bg-[#FAF9F6]"
                        >
                          <div className="text-xs font-mono text-zinc-500">
                            Perkiraan DDC {idea.ddcHint}
                          </div>
                          <p className="text-sm font-semibold text-zinc-900 mt-0.5">
                            {idea.title} — {idea.author}
                          </p>
                          <p className="text-xs text-zinc-600 mt-1">{idea.reason}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
