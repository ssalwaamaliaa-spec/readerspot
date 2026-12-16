import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Atom,
  BookOpen,
  Brain,
  Briefcase,
  Compass,
  Cpu,
  Flame,
  HeartHandshake,
  Languages,
  Palette,
  QrCode,
  Search,
  Sparkles,
  UserPlus,
  Wrench,
  X,
} from 'lucide-react';
import { BookDetailModal } from './components/BookDetailModal';
import { CirculationAndWaView } from './components/CirculationAndWaView';
import { MemberModal } from './components/MemberModal';
import { QrCirculationView } from './components/QrCirculationView';
import { ReaderspotLogo } from './components/ReaderspotLogo';
import { VectorAvatar } from './components/VectorAvatar';
import { VectorBookCover } from './components/VectorBookCover';
import {
  createBundledSeedSnapshot,
  loadLibrarySnapshot,
  mutateLocalCheckReminders,
  mutateLocalCreateLoan,
  mutateLocalPayFine,
  mutateLocalRegisterMember,
  mutateLocalReturnLoan,
  mutateLocalSimulateDays,
  mutateLocalUpdateMember,
  parseJsonOrThrow,
  type DataSourceMode,
} from './services/libraryClient';
import { DDC_CATEGORIES } from './shared/ddcCatalog';
import type {
  Book,
  LibrarySnapshot,
  LoanType,
  Member,
  MemberAvatarConfig,
} from './shared/types';

type ActiveTab = 'home' | 'catalog' | 'qr' | 'circulation';

const DDC_ICON_MAP: Record<string, React.FC<{ className?: string }>> = {
  '000': Cpu,
  '100': Brain,
  '200': HeartHandshake,
  '300': Briefcase,
  '400': Languages,
  '500': Atom,
  '600': Wrench,
  '700': Palette,
  '800': BookOpen,
  '900': Compass,
};

const MENU_ITEMS: Array<{ id: ActiveTab; label: string }> = [
  { id: 'home', label: 'Beranda' },
  { id: 'catalog', label: 'Katalog DDC' },
  { id: 'qr', label: 'Pinjam QR' },
  { id: 'circulation', label: 'Sirkulasi & WA' },
];

export default function App() {
  const [snapshot, setSnapshot] = useState<LibrarySnapshot>(() =>
    createBundledSeedSnapshot()
  );
  const [dataSourceMode, setDataSourceMode] = useState<DataSourceMode>('local');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDdc, setSelectedDdc] = useState<string>('all');
  const [availabilityFilter, setAvailabilityFilter] = useState<
    'all' | 'available' | 'onsite'
  >('all');

  const [activeMemberId, setActiveMemberId] = useState<string | null>(null);
  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [detailBookId, setDetailBookId] = useState<string | null>(null);
  const [qrPreselectBookId, setQrPreselectBookId] = useState<string | null>(
    null
  );
  const [qrInitialLoanType, setQrInitialLoanType] =
    useState<LoanType>('take_home');
  const [qrFocusNonce, setQrFocusNonce] = useState(0);

  const fetchLibraryData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const result = await loadLibrarySnapshot();
      setSnapshot(result.snapshot);
      setDataSourceMode(result.mode);
      setActiveMemberId(
        (prev) => prev ?? result.snapshot.members[0]?.id ?? null
      );
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Terjadi kesalahan saat menyiapkan katalog perpustakaan.';
      console.error('[readerspot] Gagal memuat data perpustakaan:', err);
      setLoadError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchLibraryData();
  }, [fetchLibraryData]);

  useEffect(() => {
    if (dataSourceMode !== 'server') return;

    const events = new EventSource('/api/events');
    events.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data) as {
          type: string;
          payload: LibrarySnapshot;
        };
        if (parsed.type === 'snapshot' && parsed.payload) {
          setSnapshot(parsed.payload);
          setActiveMemberId(
            (prev) => prev ?? parsed.payload.members[0]?.id ?? null
          );
        }
      } catch (err) {
        console.warn('[readerspot] Gagal mem-parsing event SSE:', err);
      }
    };
    events.onerror = () => {
      if (events.readyState === EventSource.CLOSED) {
        events.close();
      }
    };

    return () => {
      events.close();
    };
  }, [dataSourceMode]);

  const books = snapshot.books;
  const members = snapshot.members;
  const loans = snapshot.loans;
  const notifications = snapshot.notifications;

  const activeMember: Member | null = useMemo(
    () => members.find((m) => m.id === activeMemberId) ?? members[0] ?? null,
    [members, activeMemberId]
  );

  const detailBook: Book | null = useMemo(
    () => books.find((b) => b.id === detailBookId) ?? null,
    [books, detailBookId]
  );

  const trendingBooks = useMemo(
    () => [...books].sort((a, b) => b.borrowCount - a.borrowCount).slice(0, 6),
    [books]
  );

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return books.filter((book) => {
      if (selectedDdc !== 'all' && book.ddcMainClass !== selectedDdc) {
        return false;
      }
      const avail =
        book.totalCopies - book.borrowedCopies - book.readingOnSiteCopies;
      if (availabilityFilter === 'available' && avail <= 0) return false;
      if (availabilityFilter === 'onsite' && book.readingOnSiteCopies <= 0) {
        return false;
      }
      if (!q) return true;
      const ddcCat = DDC_CATEGORIES.find((d) => d.code === book.ddcMainClass);
      const haystack = [
        book.title,
        book.author,
        book.ddcCode,
        book.synopsis,
        book.qrCode,
        ddcCat?.friendlyName ?? '',
        ddcCat?.officialName ?? '',
        ...book.keywords,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [books, searchQuery, selectedDdc, availabilityFilter]);

  const activeDdcInfo = useMemo(
    () => DDC_CATEGORIES.find((d) => d.code === selectedDdc) ?? null,
    [selectedDdc]
  );

  const handleRegisterMember = async (payload: {
    name: string;
    whatsapp: string;
    avatar: MemberAvatarConfig;
  }) => {
    if (dataSourceMode === 'server') {
      try {
        const res = await fetch('/api/members', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await parseJsonOrThrow(res, 'Gagal mendaftar.');
        setActiveMemberId(data.member.id);
        return;
      } catch (err) {
        if (
          err instanceof Error &&
          !err.message.includes('Respons server bukan JSON') &&
          !err.message.includes('Failed to fetch')
        ) {
          throw err;
        }
        setDataSourceMode('local');
      }
    }
    const localRes = mutateLocalRegisterMember(snapshot, payload);
    setSnapshot(localRes.snapshot);
    setActiveMemberId(localRes.member.id);
  };

  const handleUpdateMember = async (
    memberId: string,
    payload: { name: string; whatsapp: string; avatar: MemberAvatarConfig }
  ) => {
    if (dataSourceMode === 'server') {
      try {
        const res = await fetch(`/api/members/${memberId}/avatar`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        await parseJsonOrThrow(res, 'Gagal memperbarui profil.');
        return;
      } catch (err) {
        if (
          err instanceof Error &&
          !err.message.includes('Respons server bukan JSON') &&
          !err.message.includes('Failed to fetch')
        ) {
          throw err;
        }
        setDataSourceMode('local');
      }
    }
    const localRes = mutateLocalUpdateMember(snapshot, memberId, payload);
    setSnapshot(localRes.snapshot);
  };

  const handleCreateLoan = async (bookIdentifier: string, type: LoanType) => {
    if (!activeMember) {
      setMemberModalOpen(true);
      throw new Error('Silakan daftar anggota terlebih dahulu.');
    }
    if (dataSourceMode === 'server') {
      try {
        const res = await fetch('/api/loans', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            bookIdentifier,
            memberId: activeMember.id,
            type,
          }),
        });
        return await parseJsonOrThrow(res, 'Peminjaman gagal.');
      } catch (err) {
        if (
          err instanceof Error &&
          !err.message.includes('Respons server bukan JSON') &&
          !err.message.includes('Failed to fetch')
        ) {
          throw err;
        }
        setDataSourceMode('local');
      }
    }
    const localRes = mutateLocalCreateLoan(snapshot, {
      bookIdentifier,
      memberId: activeMember.id,
      type,
    });
    setSnapshot(localRes.snapshot);
    return { loan: localRes.loan, book: localRes.book };
  };

  const handleReturnQr = async (ticketOrBookQr: string) => {
    if (dataSourceMode === 'server') {
      try {
        const res = await fetch('/api/loans/return', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ticketOrBookQr,
            memberId: activeMember?.id,
          }),
        });
        return await parseJsonOrThrow(res, 'Pengembalian gagal.');
      } catch (err) {
        if (
          err instanceof Error &&
          !err.message.includes('Respons server bukan JSON') &&
          !err.message.includes('Failed to fetch')
        ) {
          throw err;
        }
        setDataSourceMode('local');
      }
    }
    const localRes = mutateLocalReturnLoan(snapshot, {
      ticketOrBookQr,
      memberId: activeMember?.id,
    });
    setSnapshot(localRes.snapshot);
    return { loan: localRes.loan, book: localRes.book };
  };

  const handleSimulateDays = async (loanId: string, days: number) => {
    if (dataSourceMode === 'server') {
      try {
        const res = await fetch(`/api/loans/${loanId}/simulate-days`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ days }),
        });
        await parseJsonOrThrow(res, 'Gagal simulasi.');
        return;
      } catch (err) {
        if (
          err instanceof Error &&
          !err.message.includes('Respons server bukan JSON') &&
          !err.message.includes('Failed to fetch')
        ) {
          throw err;
        }
        setDataSourceMode('local');
      }
    }
    setSnapshot(mutateLocalSimulateDays(snapshot, loanId, days));
  };

  const handlePayFine = async (loanId: string) => {
    if (dataSourceMode === 'server') {
      try {
        const res = await fetch(`/api/loans/${loanId}/pay-fine`, {
          method: 'POST',
        });
        await parseJsonOrThrow(res, 'Gagal melunasi denda.');
        return;
      } catch (err) {
        if (
          err instanceof Error &&
          !err.message.includes('Respons server bukan JSON') &&
          !err.message.includes('Failed to fetch')
        ) {
          throw err;
        }
        setDataSourceMode('local');
      }
    }
    setSnapshot(mutateLocalPayFine(snapshot, loanId));
  };

  const handleCheckReminders = async () => {
    if (dataSourceMode === 'server') {
      try {
        const res = await fetch('/api/notifications/check-reminders', {
          method: 'POST',
        });
        await parseJsonOrThrow(res, 'Gagal memeriksa pengingat.');
        return;
      } catch {
        setDataSourceMode('local');
      }
    }
    setSnapshot(mutateLocalCheckReminders(snapshot));
  };

  const openQrForBook = (bookId: string) => {
    setQrPreselectBookId(bookId);
    setQrInitialLoanType('take_home');
    setQrFocusNonce((n) => n + 1);
    setActiveTab('qr');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openQrForOnsiteReading = () => {
    setQrPreselectBookId(null);
    setQrInitialLoanType('read_onsite');
    setQrFocusNonce((n) => n + 1);
    setActiveTab('qr');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleHeroSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveTab('catalog');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FBF8F1] flex items-center justify-center p-6">
        <div className="space-y-3 text-center">
          <ReaderspotLogo size={48} className="mx-auto animate-pulse" />
          <p className="text-sm font-medium text-[#596459]">
            Menyiapkan koleksi readerspot...
          </p>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-screen bg-[#FBF8F1] flex items-center justify-center p-6">
        <div className="max-w-md bg-[#FDFBF7] border border-[#DFD9CC] rounded-2xl p-6 text-center space-y-3">
          <p className="font-display text-xl text-[#242B24]">
            Gagal Memuat Perpustakaan
          </p>
          <p className="text-sm text-[#596459]">{loadError}</p>
          <button
            type="button"
            onClick={() => void fetchLibraryData()}
            className="px-4 py-2 text-sm font-semibold text-white bg-[#4E6A54] hover:bg-[#3F5744] rounded-xl transition-colors"
          >
            Muat Ulang
          </button>
        </div>
      </div>
    );
  }

  const centeredMenu = (
    <nav
      aria-label="Menu navigasi utama"
      className="flex justify-center py-2"
    >
      <div className="inline-flex flex-wrap items-center justify-center gap-1.5 p-1.5 bg-[#EFECE2] border border-[#DCD6C7] rounded-2xl">
        {MENU_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-[#4E6A54] text-white shadow-sm'
                  : 'text-[#435044] hover:text-[#242B24] hover:bg-[#FBF8F1]/70'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF8F1] text-[#242B24]">
      {/* Minimal Header (IM Fell DW Pica Brand + Botanical Logo & Profile Action) */}
      <header className="sticky top-0 z-30 bg-[#FBF8F1]/95 backdrop-blur-sm border-b border-[#E4DFD3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 text-left"
          >
            <ReaderspotLogo size={36} />
            <span className="flex flex-col leading-none">
              <span className="text-2xl font-display tracking-tight text-[#242B24] leading-none">
                readerspot
              </span>
              <span className="text-[10px] tracking-[0.18em] text-[#6B796C] font-sans font-normal leading-none mt-1">
                digital library
              </span>
            </span>
          </button>

          <div className="flex items-center gap-3 shrink-0">
            {activeMember ? (
              <button
                type="button"
                onClick={() => setMemberModalOpen(true)}
                className="inline-flex items-center gap-2.5 pl-1.5 pr-3.5 py-1.5 rounded-full bg-[#FDFBF7] border border-[#D7D2C3] hover:border-[#738C78] transition-colors whitespace-nowrap shrink-0"
              >
                <VectorAvatar config={activeMember.avatar} size={30} />
                <span className="text-xs font-semibold text-[#242B24] max-w-[120px] truncate">
                  {activeMember.name}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setMemberModalOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#4E6A54] hover:bg-[#3F5744] rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                <UserPlus className="w-4 h-4" />
                Daftar Anggota
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Viewport */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-8 sm:py-10 space-y-10">
        {activeTab === 'home' && (
          <>
            {/* Top Search Hero Section */}
            <section className="pt-2 pb-2">
              <div className="max-w-3xl mx-auto text-center space-y-5">
                <div className="space-y-2">
                  <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl text-[#242B24] tracking-tight leading-[1.1] [text-wrap:balance]">
                    Your Favorite Reading Spot
                  </h1>
                  <p className="font-display italic text-lg sm:text-xl font-medium text-[#4E6A54]">
                    your journey starts here
                  </p>
                </div>

                <form
                  onSubmit={handleHeroSearchSubmit}
                  className="flex flex-col sm:flex-row gap-2.5 pt-1"
                >
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-[#738C78] absolute left-4 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Cari judul, penulis, topik (misal: stoikisme, novel, AI)..."
                      className="w-full pl-11 pr-4 py-3.5 text-sm bg-[#FDFBF7] border border-[#CFC9BA] rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#4E6A54] focus:bg-white text-[#242B24] placeholder:text-[#7D877D]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-6 py-3.5 text-sm font-semibold text-white bg-[#4E6A54] hover:bg-[#3F5744] rounded-2xl transition-colors whitespace-nowrap shrink-0"
                  >
                    Cari Koleksi
                  </button>
                </form>

                {/* Quick Category Shortcuts */}
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <span className="text-xs text-[#596459]">Topik populer:</span>
                  {[
                    { code: '100', label: '100 Pengembangan Diri' },
                    { code: '800', label: '800 Novel & Sastra' },
                    { code: '000', label: '000 Komputer & AI' },
                    { code: '300', label: '300 Ekonomi & Bisnis' },
                  ].map((quick) => (
                    <button
                      key={quick.code}
                      type="button"
                      onClick={() => {
                        setSelectedDdc(quick.code);
                        setActiveTab('catalog');
                      }}
                      className="px-3 py-1 text-xs font-medium text-[#374438] bg-[#EEF3ED] hover:bg-[#E0EAE0] rounded-lg transition-colors whitespace-nowrap"
                    >
                      {quick.label}
                    </button>
                  ))}
                </div>

                {/* Kolom Baca Buku di Tempat -> langsung ke menu Pinjam QR */}
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={openQrForOnsiteReading}
                    className="w-full max-w-xl mx-auto flex items-center justify-between gap-4 px-5 py-3.5 rounded-2xl bg-[#EEF3ED] hover:bg-[#E2ECE0] border border-[#C9D7C8] transition-colors text-left"
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <span className="w-9 h-9 rounded-xl bg-[#4E6A54] text-white flex items-center justify-center shrink-0">
                        <QrCode className="w-4 h-4" />
                      </span>
                      <span className="text-sm sm:text-base font-semibold text-[#242B24]">
                        Baca Buku di Tempat? Yuk Scan QR
                      </span>
                    </span>
                    <span className="text-xs font-semibold text-[#4E6A54] whitespace-nowrap shrink-0">
                      Buka Pinjam QR →
                    </span>
                  </button>
                </div>
              </div>
            </section>

            {/* Centered Navigation Menu (Moved from top bar to center) */}
            {centeredMenu}

            {/* Trending / Most Borrowed Books + Synopsis */}
            <section className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B96B5C]">
                    <Flame className="w-4 h-4" />
                    Pilihan Pemustaka
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl text-[#242B24] tracking-tight mt-1">
                    Buku Sedang Diminati & Paling Banyak Dipinjam
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('catalog')}
                  className="text-sm font-semibold text-[#4E6A54] hover:text-[#2F4534] whitespace-nowrap self-start sm:self-auto"
                >
                  Lihat Semua {books.length} Koleksi →
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {trendingBooks.map((book) => {
                  const available = Math.max(
                    0,
                    book.totalCopies -
                      book.borrowedCopies -
                      book.readingOnSiteCopies
                  );
                  const ddcInfo = DDC_CATEGORIES.find(
                    (d) => d.code === book.ddcMainClass
                  );

                  return (
                    <article
                      key={book.id}
                      className="bg-[#FDFBF7] border border-[#DFD9CC] rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-[#A8BBA9] transition-colors"
                    >
                      <div className="space-y-4">
                        <div className="flex gap-4">
                          <VectorBookCover book={book} size="md" />
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <p className="text-xs text-[#596459] font-medium truncate">
                              <span className="font-mono text-[#242B24] tabular-nums">
                                DDC {book.ddcCode}
                              </span>{' '}
                              · {ddcInfo?.friendlyName}
                            </p>
                            <h3 className="text-base font-bold text-[#242B24] leading-snug">
                              {book.title}
                            </h3>
                            <p className="text-xs text-[#596459]">{book.author}</p>
                            <p className="text-xs font-semibold text-[#B96B5C] tabular-nums pt-1">
                              {book.borrowCount}x dipinjam ·{' '}
                              <span
                                className={
                                  available > 0
                                    ? 'text-[#4E6A54]'
                                    : 'text-[#B94A3E]'
                                }
                              >
                                {available > 0
                                  ? `${available} tersedia`
                                  : 'Sedang penuh'}
                              </span>
                            </p>
                            {book.readingOnSiteCopies > 0 && (
                              <p className="text-[11px] font-medium text-[#4E6A54] tabular-nums">
                                {book.readingOnSiteCopies} sedang dibaca di tempat
                              </p>
                            )}
                          </div>
                        </div>

                        <p className="text-sm text-[#434D43] leading-relaxed line-clamp-3">
                          {book.synopsis}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-[#EAE4D7] flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => openQrForBook(book.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#4E6A54] hover:bg-[#3F5744] rounded-xl transition-colors whitespace-nowrap"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                          Pinjam / Baca QR
                        </button>
                        <button
                          type="button"
                          onClick={() => setDetailBookId(book.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#2F4534] bg-[#EEF3ED] hover:bg-[#DFEBDF] rounded-xl transition-colors whitespace-nowrap"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-[#B96B5C]" />
                          Detail & AI Serupa
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* Plain-Language DDC Explorer */}
            <section className="space-y-5">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl text-[#242B24] tracking-tight">
                  Jelajah Rak DDC yang Mudah Dipahami
                </h2>
                <p className="text-sm text-[#596459] mt-1">
                  Tidak perlu menghafal kode pustakawan. Pilih topik sehari-hari di bawah ini untuk langsung melihat rak bukunya.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
                {DDC_CATEGORIES.map((ddc) => {
                  const IconComponent = DDC_ICON_MAP[ddc.code] ?? BookOpen;
                  const count = books.filter(
                    (b) => b.ddcMainClass === ddc.code
                  ).length;
                  return (
                    <button
                      key={ddc.code}
                      type="button"
                      onClick={() => {
                        setSelectedDdc(ddc.code);
                        setActiveTab('catalog');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="text-left bg-[#FDFBF7] border border-[#DFD9CC] hover:border-[#738C78] rounded-2xl p-4 flex flex-col justify-between gap-3 transition-colors"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between">
                          <div
                            className="w-9 h-9 rounded-xl flex items-center justify-center text-white"
                            style={{ backgroundColor: ddc.accentHex }}
                          >
                            <IconComponent className="w-4 h-4" />
                          </div>
                          <span className="font-mono text-xs font-semibold text-[#596459] tabular-nums">
                            {ddc.code}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-[#242B24] leading-snug">
                          {ddc.friendlyName}
                        </h3>
                        <p className="text-xs text-[#596459] leading-relaxed line-clamp-2">
                          {ddc.plainExplanation}
                        </p>
                      </div>
                      <p className="text-xs font-semibold text-[#4E6A54] tabular-nums pt-1">
                        {count} koleksi →
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>
          </>
        )}

        {activeTab !== 'home' && centeredMenu}

        {activeTab === 'catalog' && (
          <section className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl text-[#242B24] tracking-tight">
                  Katalog & Klasifikasi DDC readerspot
                </h2>
                <p className="text-sm text-[#596459] mt-1">
                  Cari berdasarkan kata kunci atau pilih rak DDC ramah awam. Ketersediaan buku diperbarui secara real-time.
                </p>
              </div>

              <div className="inline-flex items-center gap-1 p-1 bg-[#EFECE2] rounded-xl self-start">
                {[
                  { id: 'all', label: 'Semua' },
                  { id: 'available', label: 'Tersedia' },
                  { id: 'onsite', label: 'Dibaca di Tempat' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      setAvailabilityFilter(
                        opt.id as 'all' | 'available' | 'onsite'
                      )
                    }
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                      availabilityFilter === opt.id
                        ? 'bg-[#4E6A54] text-white shadow-sm'
                        : 'text-[#596459] hover:text-[#242B24]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Search Input */}
            <div className="space-y-2">
              <p className="font-display italic text-base font-medium text-[#4E6A54]">
                your journey starts here
              </p>
              <div className="relative">
                <Search className="w-4 h-4 text-[#738C78] absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Ketik kata kunci judul, penulis, topik, atau kode QR/DDC..."
                  className="w-full pl-11 pr-10 py-3.5 text-sm bg-[#FDFBF7] border border-[#D7D2C3] rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#4E6A54]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Hapus kata kunci"
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-[#738C78] hover:text-[#242B24]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Friendly DDC Filter Strip */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setSelectedDdc('all')}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap shrink-0 ${
                    selectedDdc === 'all'
                      ? 'bg-[#242B24] text-white border-[#242B24]'
                      : 'bg-[#FDFBF7] text-[#374438] border-[#DFD9CC] hover:bg-[#F2EFE5]'
                  }`}
                >
                  Semua Kelas DDC ({books.length})
                </button>
                {DDC_CATEGORIES.map((ddc) => (
                  <button
                    key={ddc.code}
                    type="button"
                    onClick={() => setSelectedDdc(ddc.code)}
                    className={`px-3.5 py-2 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap shrink-0 ${
                      selectedDdc === ddc.code
                        ? 'text-white border-transparent'
                        : 'bg-[#FDFBF7] text-[#374438] border-[#DFD9CC] hover:bg-[#F2EFE5]'
                    }`}
                    style={
                      selectedDdc === ddc.code
                        ? { backgroundColor: ddc.accentHex }
                        : undefined
                    }
                  >
                    {ddc.code} · {ddc.friendlyName}
                  </button>
                ))}
              </div>

              {activeDdcInfo && (
                <div className="bg-[#FDFBF7] border border-[#DFD9CC] rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="text-xs text-[#434D43]">
                    <span className="font-bold text-[#242B24]">
                      Kelas DDC {activeDdcInfo.code} ({activeDdcInfo.officialName}):
                    </span>{' '}
                    {activeDdcInfo.plainExplanation}
                  </div>
                  <div className="text-xs text-[#596459] whitespace-nowrap">
                    Contoh: {activeDdcInfo.examples.join(' · ')}
                  </div>
                </div>
              )}
            </div>

            {/* Catalog Results */}
            {filteredBooks.length === 0 ? (
              <div className="bg-[#FDFBF7] border border-[#DFD9CC] rounded-2xl p-10 text-center space-y-3">
                <p className="font-display text-xl text-[#242B24]">
                  Tidak ada buku yang cocok dengan pencarianmu
                </p>
                <p className="text-sm text-[#596459]">
                  Coba ubah kata kunci atau pilih &ldquo;Semua Kelas DDC&rdquo; untuk melihat seluruh koleksi.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedDdc('all');
                    setAvailabilityFilter('all');
                  }}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#4E6A54] rounded-xl"
                >
                  Atur Ulang Filter
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {filteredBooks.map((book) => {
                  const available = Math.max(
                    0,
                    book.totalCopies -
                      book.borrowedCopies -
                      book.readingOnSiteCopies
                  );
                  const ddcInfo = DDC_CATEGORIES.find(
                    (d) => d.code === book.ddcMainClass
                  );

                  return (
                    <article
                      key={book.id}
                      className="bg-[#FDFBF7] border border-[#DFD9CC] rounded-2xl p-5 flex flex-col sm:flex-row gap-5 justify-between"
                    >
                      <VectorBookCover book={book} size="md" />

                      <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                        <div className="space-y-1.5">
                          <div className="text-xs text-[#596459]">
                            <span className="font-mono font-semibold text-[#242B24] tabular-nums">
                              DDC {book.ddcCode}
                            </span>{' '}
                            · {ddcInfo?.friendlyName} ·{' '}
                            <span className="font-mono">{book.qrCode}</span>
                          </div>
                          <h3 className="text-lg font-bold text-[#242B24] leading-snug">
                            {book.title}
                          </h3>
                          <p className="text-xs text-[#596459]">
                            {book.author} · {book.year}
                          </p>
                          <p className="text-sm text-[#434D43] line-clamp-2 pt-1">
                            {book.synopsis}
                          </p>
                        </div>

                        <div className="space-y-3 pt-2 border-t border-[#EAE4D7]">
                          <div className="flex flex-wrap items-center gap-3 text-xs tabular-nums">
                            <span
                              className={`font-semibold ${
                                available > 0
                                  ? 'text-[#4E6A54]'
                                  : 'text-[#B94A3E]'
                              }`}
                            >
                              {available} dari {book.totalCopies} tersedia
                            </span>
                            <span className="text-[#BDB6A6]">·</span>
                            <span className="text-[#4E6A54] font-medium">
                              {book.readingOnSiteCopies} baca di tempat
                            </span>
                            <span className="text-[#BDB6A6]">·</span>
                            <span className="text-[#596459]">
                              {book.borrowedCopies} dibawa pulang
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openQrForBook(book.id)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#4E6A54] hover:bg-[#3F5744] rounded-xl transition-colors whitespace-nowrap"
                            >
                              <QrCode className="w-3.5 h-3.5" />
                              Pinjam / Baca QR
                            </button>
                            <button
                              type="button"
                              onClick={() => setDetailBookId(book.id)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#2F4534] bg-[#EEF3ED] hover:bg-[#DFEBDF] rounded-xl transition-colors whitespace-nowrap"
                            >
                              <Sparkles className="w-3.5 h-3.5 text-[#B96B5C]" />
                              Sinopsis & AI Serupa
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {activeTab === 'qr' && (
          <QrCirculationView
            books={books}
            loans={loans}
            activeMember={activeMember}
            preselectedBookId={qrPreselectBookId}
            initialLoanType={qrInitialLoanType}
            qrFocusNonce={qrFocusNonce}
            onBorrowOrRead={handleCreateLoan}
            onReturnQr={handleReturnQr}
            onOpenRegistration={() => setMemberModalOpen(true)}
          />
        )}

        {activeTab === 'circulation' && (
          <CirculationAndWaView
            books={books}
            members={members}
            loans={loans}
            notifications={notifications}
            fineRatePerDay={snapshot.fineRatePerDay ?? 2000}
            onSimulateDays={handleSimulateDays}
            onPayFine={handlePayFine}
            onReturnQr={async (qr) => {
              await handleReturnQr(qr);
            }}
            onCheckReminders={handleCheckReminders}
          />
        )}
      </main>

      {/* Quiet Botanical Editorial Footer */}
      <footer className="border-t border-[#E4DFD3] bg-[#F4EFE4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#596459]">
          <p className="font-display text-base text-[#242B24]">
            readerspot · Perpustakaan Digital
          </p>
          <p className="text-center sm:text-right">
            Baca di Tempat 4 jam · Pinjam Bawa Pulang 7 hari · Denda otomatis Rp 2.000/hari · Pengingat WhatsApp otomatis
          </p>
        </div>
      </footer>

      {/* Modals */}
      <MemberModal
        isOpen={memberModalOpen}
        onClose={() => setMemberModalOpen(false)}
        members={members}
        activeMember={activeMember}
        onSelectMember={(m) => setActiveMemberId(m.id)}
        onRegisterMember={handleRegisterMember}
        onUpdateMember={handleUpdateMember}
      />

      <BookDetailModal
        book={detailBook}
        allBooks={books}
        activeMember={activeMember}
        onClose={() => setDetailBookId(null)}
        onSelectBook={(nextBook) => setDetailBookId(nextBook.id)}
        onQuickBorrow={async (book, type) => {
          await handleCreateLoan(book.qrCode, type);
        }}
        onOpenRegistration={() => {
          setDetailBookId(null);
          setMemberModalOpen(true);
        }}
      />
    </div>
  );
}
