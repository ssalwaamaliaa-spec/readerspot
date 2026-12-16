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
        throw new Error(
          data.error || `Gagal memuat rekomendasi AI (HTTP ${res.status}).`
        );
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D241E]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-detail-title"
    >
      <div className="w-full max-w-3xl bg-[#FDFBF7] border border-[#DFD9CC] rounded-2xl overflow-hidden shadow-xl max-h-[90vh] flex flex-col">
        {/* Top Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E6E0D3] shrink-0">
          <div className="flex items-center gap-2 text-xs text-[#596459] font-medium">
            <span className="font-mono text-[#242B24] font-semibold tabular-nums">
              DDC {book.ddcCode}
            </span>
            <span aria-hidden="true">·</span>
            <span>{ddcInfo?.friendlyName ?? 'Koleksi Umum'}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[#596459] hover:text-[#242B24] hover:bg-[#EFECE2] transition-colors"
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
                  className="font-display text-2xl sm:text-3xl text-[#242B24] tracking-tight"
                >
                  {book.title}
                </h2>
                <p className="text-sm text-[#596459] mt-1">
                  {book.author} · {book.publisher} · {book.year} ·{' '}
                  <span className="tabular-nums">{book.pages} hlm</span>
                </p>
              </div>

              {ddcInfo && (
                <p className="text-xs text-[#434D43] bg-[#F4EFE4] border border-[#E2DCCE] rounded-xl px-3.5 py-2.5">
                  <span className="font-semibold text-[#242B24]">
                    Rak {ddcInfo.code} ({ddcInfo.friendlyName}):
                  </span>{' '}
                  {ddcInfo.plainExplanation}
                </p>
              )}

              <div>
                <h3 className="text-xs font-semibold text-[#596459] mb-1">
                  Sinopsis Singkat
                </h3>
                <p className="text-[15px] leading-relaxed text-[#2F382F]">
                  {book.synopsis}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3 pt-2 border-t border-[#E6E0D3]">
                <div>
                  <p className="text-xs text-[#596459]">Tersedia di Rak</p>
                  <p
                    className={`text-xl font-bold font-mono tabular-nums mt-0.5 ${
                      available > 0 ? 'text-[#4E6A54]' : 'text-[#B94A3E]'
                    }`}
                  >
                    {available} / {book.totalCopies}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#596459]">Baca di Tempat</p>
                  <p className="text-xl font-bold font-mono tabular-nums text-[#63806B] mt-0.5">
                    {book.readingOnSiteCopies}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#596459]">Dipinjam Pulang</p>
                  <p className="text-xl font-bold font-mono tabular-nums text-[#B88D48] mt-0.5">
                    {book.borrowedCopies}
                  </p>
                </div>
              </div>

              {borrowError && (
                <p className="text-xs font-medium text-[#B94A3E] bg-[#FDF2F0] border border-[#ECCBC6] rounded-lg px-3 py-2">
                  {borrowError}
                </p>
              )}
              {borrowSuccess && (
                <p className="text-xs font-medium text-[#2F4534] bg-[#EEF3ED] border border-[#C9D7C8] rounded-lg px-3 py-2">
                  {borrowSuccess}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  disabled={available <= 0 || borrowLoading !== null}
                  onClick={() => handleBorrow('read_onsite')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#242B24] bg-[#F2E5C6] hover:bg-[#EAD8AD] disabled:opacity-50 rounded-xl transition-colors whitespace-nowrap"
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
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#4E6A54] hover:bg-[#3F5744] disabled:opacity-50 rounded-xl transition-colors whitespace-nowrap"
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
          <div className="pt-6 border-t border-[#E6E0D3] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg text-[#242B24]">
                  Rekomendasi Bacaan Serupa dengan AI
                </h3>
                <p className="text-xs text-[#596459] mt-0.5">
                  Temukan alternatif buku lain di katalog readerspot dengan tema atau gaya senada
                </p>
              </div>
              <button
                type="button"
                onClick={handleFetchAi}
                disabled={aiLoading}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#B96B5C] hover:bg-[#A4594B] disabled:opacity-60 rounded-xl transition-colors whitespace-nowrap shrink-0"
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
              <div className="text-xs font-medium text-[#B94A3E] bg-[#FDF2F0] border border-[#ECCBC6] rounded-xl p-3.5">
                {aiError}
              </div>
            )}

            {aiLoading && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-32 rounded-xl border border-[#DFD9CC] bg-[#F4EFE4] animate-pulse p-4"
                  />
                ))}
              </div>
            )}

            {aiResult && !aiLoading && (
              <div className="space-y-4">
                <p className="text-sm text-[#374438] bg-[#F4EFE4] border border-[#DFD9CC] rounded-xl p-3.5">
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
                        className="text-left p-4 rounded-xl border border-[#DFD9CC] hover:border-[#738C78] bg-white transition-colors flex flex-col justify-between gap-3"
                      >
                        <div>
                          <div className="text-[11px] font-semibold text-[#4E6A54]">
                            {match.matchLabel} · DDC {matchedBook.ddcCode}
                          </div>
                          <h4 className="text-sm font-bold text-[#242B24] mt-1">
                            {matchedBook.title}
                          </h4>
                          <p className="text-xs text-[#596459] mt-0.5">
                            {matchedBook.author}
                          </p>
                          <p className="text-xs text-[#434D43] mt-2 leading-relaxed">
                            {match.similarityReason}
                          </p>
                        </div>
                        <div className="flex items-center justify-between text-xs font-medium pt-2 border-t border-[#EAE4D7]">
                          <span
                            className={
                              avail > 0 ? 'text-[#4E6A54]' : 'text-[#B94A3E]'
                            }
                          >
                            {avail > 0 ? `${avail} tersedia` : 'Sedang habis'}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[#4E6A54]">
                            Lihat <ArrowRight className="w-3 h-3" />
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {aiResult.furtherReadingIdeas.length > 0 && (
                  <div className="pt-2">
                    <h4 className="text-xs font-semibold text-[#596459] mb-2">
                      Referensi Tambahan Pilihan AI
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {aiResult.furtherReadingIdeas.map((idea, idx) => (
                        <div
                          key={idx}
                          className="p-3.5 rounded-xl border border-[#DFD9CC] bg-[#F4EFE4]"
                        >
                          <div className="text-xs font-mono text-[#596459]">
                            Perkiraan DDC {idea.ddcHint}
                          </div>
                          <p className="text-sm font-semibold text-[#242B24] mt-0.5">
                            {idea.title} — {idea.author}
                          </p>
                          <p className="text-xs text-[#434D43] mt-1">{idea.reason}</p>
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
