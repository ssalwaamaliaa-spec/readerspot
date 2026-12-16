import { INITIAL_BOOKS } from '../shared/ddcCatalog';
import type {
  Book,
  LibrarySnapshot,
  Loan,
  LoanType,
  Member,
  MemberAvatarConfig,
  NotificationTriggerType,
  WhatsAppNotification,
} from '../shared/types';

export const FINE_RATE_PER_DAY = 2000;
export const ONSITE_OVERDUE_FLAT_FINE = 5000;
const LOCAL_STORAGE_KEY = 'readerspot_local_snapshot_v1';

export type DataSourceMode = 'server' | 'local';

function normalizeWhatsapp(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith('8')) {
    return `62${digits}`;
  }
  return digits;
}

function formatRupiah(amount: number): string {
  return `Rp ${amount.toLocaleString('id-ID')}`;
}

function formatTanggalId(iso: string): string {
  return new Date(iso).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function createBundledSeedSnapshot(): LibrarySnapshot {
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  const members: Member[] = [
    {
      id: 'mem-1',
      memberCode: 'RS-2026-001',
      name: 'Rani Pratiwi',
      whatsapp: '6281234567890',
      avatar: { animal: 'fox', bg: 'coral', accessory: 'glasses' },
      createdAt: new Date(now - 14 * dayMs).toISOString(),
    },
    {
      id: 'mem-2',
      memberCode: 'RS-2026-002',
      name: 'Bima Mahendra',
      whatsapp: '6285678901234',
      avatar: { animal: 'owl', bg: 'indigo', accessory: 'beret' },
      createdAt: new Date(now - 9 * dayMs).toISOString(),
    },
  ];

  const books: Book[] = INITIAL_BOOKS.map((b) => ({
    ...b,
    borrowedCopies: 0,
    readingOnSiteCopies: 0,
  }));

  const loans: Loan[] = [
    {
      id: 'loan-seed-1',
      ticketQr: 'RSP-TX-1041',
      bookId: 'bk-02',
      memberId: 'mem-1',
      type: 'take_home',
      status: 'active',
      borrowedAt: new Date(now - 6 * dayMs).toISOString(),
      dueAt: new Date(now + 1 * dayMs).toISOString(),
      returnedAt: null,
      simulatedDaysOffset: 0,
      fineAmount: 0,
      finePaid: false,
    },
    {
      id: 'loan-seed-2',
      ticketQr: 'RSP-TX-1042',
      bookId: 'bk-01',
      memberId: 'mem-2',
      type: 'read_onsite',
      status: 'active',
      borrowedAt: new Date(now - 2 * 60 * 60 * 1000).toISOString(),
      dueAt: new Date(now + 4 * 60 * 60 * 1000).toISOString(),
      returnedAt: null,
      simulatedDaysOffset: 0,
      fineAmount: 0,
      finePaid: false,
    },
    {
      id: 'loan-seed-3',
      ticketQr: 'RSP-TX-1038',
      bookId: 'bk-04',
      memberId: 'mem-2',
      type: 'take_home',
      status: 'active',
      borrowedAt: new Date(now - 10 * dayMs).toISOString(),
      dueAt: new Date(now - 3 * dayMs).toISOString(),
      returnedAt: null,
      simulatedDaysOffset: 0,
      fineAmount: 3 * FINE_RATE_PER_DAY,
      finePaid: false,
    },
  ];

  for (const loan of loans) {
    const book = books.find((b) => b.id === loan.bookId);
    if (book && loan.status === 'active') {
      if (loan.type === 'take_home') book.borrowedCopies += 1;
      if (loan.type === 'read_onsite') book.readingOnSiteCopies += 1;
    }
  }

  const notifications: WhatsAppNotification[] = [
    {
      id: 'wa-seed-1',
      loanId: 'loan-seed-1',
      memberId: 'mem-1',
      memberName: 'Rani Pratiwi',
      whatsappNumber: '6281234567890',
      bookTitle: 'Filosofi Teras',
      triggerType: 'due_soon_h1',
      message:
        'Halo Rani Pratiwi! Pengingat ramah dari readerspot: buku "Filosofi Teras" (Tiket RSP-TX-1041) akan jatuh tempo besok (' +
        formatTanggalId(loans[0].dueAt) +
        '). Jangan lupa kembalikan lewat scan QR agar terhindar dari denda Rp 2.000/hari ya.',
      status: 'sent_auto',
      channelInfo: 'WhatsApp Otomatis readerspot',
      createdAt: new Date(now - 25 * 60 * 1000).toISOString(),
    },
    {
      id: 'wa-seed-2',
      loanId: 'loan-seed-3',
      memberId: 'mem-2',
      memberName: 'Bima Mahendra',
      whatsappNumber: '6285678901234',
      bookTitle: 'Psikologi Uang di Rumah Tangga',
      triggerType: 'overdue_fine',
      message:
        'Halo Bima Mahendra, buku "Psikologi Uang di Rumah Tangga" (Tiket RSP-TX-1038) telah melewati batas kembali sejak ' +
        formatTanggalId(loans[2].dueAt) +
        '. Denda keterlambatan otomatis saat ini: Rp 6.000 (3 hari). Silakan kembalikan melalui menu QR di readerspot.',
      status: 'sent_auto',
      channelInfo: 'WhatsApp Otomatis readerspot',
      createdAt: new Date(now - 10 * 60 * 1000).toISOString(),
    },
  ];

  return {
    books,
    members,
    loans,
    notifications,
    serverTime: new Date().toISOString(),
    fineRatePerDay: FINE_RATE_PER_DAY,
    onsiteOverdueFlatFine: ONSITE_OVERDUE_FLAT_FINE,
  };
}

function loadLocalSnapshot(): LibrarySnapshot {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) {
      const seed = createBundledSeedSnapshot();
      saveLocalSnapshot(seed);
      return seed;
    }
    const parsed = JSON.parse(raw) as LibrarySnapshot;
    if (
      !Array.isArray(parsed.books) ||
      parsed.books.length === 0 ||
      !Array.isArray(parsed.members)
    ) {
      throw new Error('Data lokal tidak lengkap');
    }
    parsed.books = parsed.books.map((book) => {
      const latest = INITIAL_BOOKS.find((b) => b.id === book.id);
      return latest
        ? {
            ...book,
            coverColor: latest.coverColor,
            coverMotif: latest.coverMotif,
          }
        : book;
    });
    return syncLocalFinesAndReminders(parsed);
  } catch {
    const seed = createBundledSeedSnapshot();
    saveLocalSnapshot(seed);
    return seed;
  }
}

function saveLocalSnapshot(snapshot: LibrarySnapshot): void {
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota restrictions
  }
}

function computeLocalLoanFine(loan: Loan, referenceNow = Date.now()): {
  overdueDays: number;
  fineAmount: number;
  isDueSoon: boolean;
} {
  if (loan.status === 'returned') {
    return { overdueDays: 0, fineAmount: loan.fineAmount, isDueSoon: false };
  }
  const effectiveNow =
    referenceNow + loan.simulatedDaysOffset * 24 * 60 * 60 * 1000;
  const dueMs = new Date(loan.dueAt).getTime();
  const diffMs = effectiveNow - dueMs;

  if (loan.type === 'read_onsite') {
    if (diffMs > 0) {
      return {
        overdueDays: Math.max(1, Math.ceil(diffMs / (24 * 60 * 60 * 1000))),
        fineAmount: ONSITE_OVERDUE_FLAT_FINE,
        isDueSoon: false,
      };
    }
    const hoursLeft = (dueMs - effectiveNow) / (60 * 60 * 1000);
    return { overdueDays: 0, fineAmount: 0, isDueSoon: hoursLeft <= 1 };
  }

  if (diffMs > 0) {
    const overdueDays = Math.ceil(diffMs / (24 * 60 * 60 * 1000));
    return {
      overdueDays,
      fineAmount: overdueDays * FINE_RATE_PER_DAY,
      isDueSoon: false,
    };
  }

  const hoursLeft = (dueMs - effectiveNow) / (60 * 60 * 1000);
  return { overdueDays: 0, fineAmount: 0, isDueSoon: hoursLeft <= 24 };
}

function buildNotification(
  loan: Loan,
  member: Member,
  book: Book,
  triggerType: NotificationTriggerType,
  message: string
): WhatsAppNotification {
  return {
    id: `wa-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    loanId: loan.id,
    memberId: member.id,
    memberName: member.name,
    whatsappNumber: member.whatsapp,
    bookTitle: book.title,
    triggerType,
    message,
    status: 'sent_auto',
    channelInfo: 'WhatsApp Otomatis readerspot',
    createdAt: new Date().toISOString(),
  };
}

function syncLocalFinesAndReminders(snapshot: LibrarySnapshot): LibrarySnapshot {
  const next: LibrarySnapshot = {
    ...snapshot,
    loans: snapshot.loans.map((l) => ({ ...l })),
    notifications: [...snapshot.notifications],
    serverTime: new Date().toISOString(),
  };

  const now = Date.now();
  for (const loan of next.loans) {
    if (loan.status !== 'active') continue;
    const { overdueDays, fineAmount, isDueSoon } = computeLocalLoanFine(loan, now);
    loan.fineAmount = fineAmount;

    const member = next.members.find((m) => m.id === loan.memberId);
    const book = next.books.find((b) => b.id === loan.bookId);
    if (!member || !book) continue;

    if (overdueDays > 0) {
      const exists = next.notifications.some(
        (n) =>
          n.loanId === loan.id &&
          n.triggerType === 'overdue_fine' &&
          n.message.includes(formatRupiah(fineAmount))
      );
      if (!exists) {
        const msg =
          loan.type === 'read_onsite'
            ? `Halo ${member.name}, sesi Baca di Tempat untuk buku "${book.title}" (Tiket ${loan.ticketQr}) melewati batas waktu hari ini. Denda keterlambatan otomatis: ${formatRupiah(fineAmount)}. Mohon segera scan QR pengembalian di meja readerspot.`
            : `Halo ${member.name}, buku "${book.title}" (Tiket ${loan.ticketQr}) terlambat ${overdueDays} hari dari tenggat ${formatTanggalId(loan.dueAt)}. Denda otomatis tercatat: ${formatRupiah(fineAmount)}. Segera kembalikan melalui scan QR readerspot ya.`;
        next.notifications.unshift(
          buildNotification(loan, member, book, 'overdue_fine', msg)
        );
      }
    } else if (isDueSoon) {
      const exists = next.notifications.some(
        (n) => n.loanId === loan.id && n.triggerType === 'due_soon_h1'
      );
      if (!exists) {
        const msg =
          loan.type === 'read_onsite'
            ? `Halo ${member.name}, sesi Baca di Tempat untuk "${book.title}" akan berakhir kurang dari 1 jam lagi. Scan QR saat selesai membaca agar buku tersedia kembali untuk pemustaka lain.`
            : `Halo ${member.name}! Pengingat otomatis readerspot: buku "${book.title}" (Tiket ${loan.ticketQr}) jatuh tempo pada ${formatTanggalId(loan.dueAt)}. Kembalikan tepat waktu agar terbebas dari denda Rp 2.000/hari.`;
        next.notifications.unshift(
          buildNotification(loan, member, book, 'due_soon_h1', msg)
        );
      }
    }
  }

  next.notifications = next.notifications.slice(0, 40);
  saveLocalSnapshot(next);
  return next;
}

export async function loadLibrarySnapshot(): Promise<{
  snapshot: LibrarySnapshot;
  mode: DataSourceMode;
  diagnosticMessage?: string;
}> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 3500);

  try {
    const res = await fetch('/api/snapshot', {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    const contentType = res.headers.get('content-type') ?? '';

    if (!res.ok) {
      throw new Error(
        `Endpoint /api/snapshot mengembalikan status HTTP ${res.status} (${res.statusText || 'Error'}).`
      );
    }

    if (!contentType.includes('application/json')) {
      throw new Error(
        `Endpoint /api/snapshot mengembalikan tipe konten "${contentType || 'tidak diketahui'}" (kemungkinan static hosting tanpa backend Express).`
      );
    }

    const data = (await res.json()) as LibrarySnapshot;
    if (!Array.isArray(data.books)) {
      throw new Error('Struktur JSON /api/snapshot tidak valid.');
    }

    return { snapshot: data, mode: 'server' };
  } catch (err) {
    const detail =
      err instanceof Error
        ? err.name === 'AbortError'
          ? 'Permintaan ke /api/snapshot melebihi batas waktu (timeout 3.5 detik).'
          : err.message
        : 'Gagal menghubungi endpoint /api/snapshot.';

    console.warn(
      '[readerspot] Backend API tidak aktif atau gagal dijangkau. Menggunakan koleksi lokal bawaan:',
      detail
    );

    return {
      snapshot: loadLocalSnapshot(),
      mode: 'local',
      diagnosticMessage: detail,
    };
  } finally {
    window.clearTimeout(timeout);
  }
}

export async function parseJsonOrThrow(res: Response, fallbackMsg: string) {
  const contentType = res.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    throw new Error(
      `Respons server bukan JSON (${res.status} ${contentType}).`
    );
  }
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || fallbackMsg);
  }
  return data;
}

export function mutateLocalRegisterMember(
  current: LibrarySnapshot,
  payload: { name: string; whatsapp: string; avatar: MemberAvatarConfig }
): { snapshot: LibrarySnapshot; member: Member } {
  const cleanName = payload.name.trim();
  const normalizedWa = normalizeWhatsapp(payload.whatsapp);
  if (cleanName.length < 2) {
    throw new Error('Nama minimal 2 karakter.');
  }
  if (normalizedWa.length < 9) {
    throw new Error('Nomor WhatsApp tidak valid (minimal 9 digit).');
  }

  const nextNum = String(current.members.length + 1).padStart(3, '0');
  const member: Member = {
    id: `mem-${Date.now().toString(36)}`,
    memberCode: `RS-2026-${nextNum}`,
    name: cleanName,
    whatsapp: normalizedWa,
    avatar: payload.avatar,
    createdAt: new Date().toISOString(),
  };

  const next: LibrarySnapshot = {
    ...current,
    members: [member, ...current.members],
  };
  saveLocalSnapshot(next);
  return { snapshot: next, member };
}

export function mutateLocalUpdateMember(
  current: LibrarySnapshot,
  memberId: string,
  patch: { name?: string; whatsapp?: string; avatar?: MemberAvatarConfig }
): { snapshot: LibrarySnapshot; member: Member } {
  const members = current.members.map((m) => ({ ...m }));
  const member = members.find((m) => m.id === memberId);
  if (!member) {
    throw new Error('Anggota tidak ditemukan.');
  }
  if (patch.name && patch.name.trim().length >= 2) {
    member.name = patch.name.trim();
  }
  if (patch.whatsapp) {
    const normalizedWa = normalizeWhatsapp(patch.whatsapp);
    if (normalizedWa.length < 9) {
      throw new Error('Nomor WhatsApp tidak valid.');
    }
    member.whatsapp = normalizedWa;
  }
  if (patch.avatar) {
    member.avatar = patch.avatar;
  }

  const next: LibrarySnapshot = { ...current, members };
  saveLocalSnapshot(next);
  return { snapshot: next, member };
}

export function mutateLocalCreateLoan(
  current: LibrarySnapshot,
  input: { bookIdentifier: string; memberId: string; type: LoanType }
): { snapshot: LibrarySnapshot; loan: Loan; book: Book } {
  const books = current.books.map((b) => ({ ...b }));
  const book = books.find(
    (b) =>
      b.id === input.bookIdentifier ||
      b.qrCode.toUpperCase() === input.bookIdentifier.trim().toUpperCase()
  );
  if (!book) {
    throw new Error('Buku dengan kode QR tersebut tidak ditemukan di katalog.');
  }

  const member = current.members.find((m) => m.id === input.memberId);
  if (!member) {
    throw new Error('Silakan daftar atau pilih profil anggota terlebih dahulu.');
  }

  const available =
    book.totalCopies - book.borrowedCopies - book.readingOnSiteCopies;
  if (available <= 0) {
    throw new Error(
      `Semua eksemplar "${book.title}" sedang dipinjam atau dibaca di tempat.`
    );
  }

  const alreadyHolding = current.loans.some(
    (l) =>
      l.bookId === book.id && l.memberId === member.id && l.status === 'active'
  );
  if (alreadyHolding) {
    throw new Error(
      `${member.name} masih memiliki transaksi aktif untuk buku "${book.title}".`
    );
  }

  const now = Date.now();
  const dueAt =
    input.type === 'read_onsite'
      ? new Date(now + 4 * 60 * 60 * 1000).toISOString()
      : new Date(now + 7 * 24 * 60 * 60 * 1000).toISOString();

  const ticketNumber = Math.floor(1000 + Math.random() * 9000);
  const loan: Loan = {
    id: `loan-${Date.now().toString(36)}`,
    ticketQr: `RSP-TX-${ticketNumber}`,
    bookId: book.id,
    memberId: member.id,
    type: input.type,
    status: 'active',
    borrowedAt: new Date(now).toISOString(),
    dueAt,
    returnedAt: null,
    simulatedDaysOffset: 0,
    fineAmount: 0,
    finePaid: false,
  };

  if (input.type === 'take_home') {
    book.borrowedCopies += 1;
  } else {
    book.readingOnSiteCopies += 1;
  }
  book.borrowCount += 1;

  const confirmMsg =
    input.type === 'read_onsite'
      ? `Halo ${member.name}, sesi Baca di Tempat untuk "${book.title}" aktif (Tiket ${loan.ticketQr}). Status buku telah diperbarui real-time. Jangan lupa scan QR saat selesai membaca.`
      : `Halo ${member.name}, peminjaman "${book.title}" berhasil (Tiket ${loan.ticketQr}). Batas kembali: ${formatTanggalId(dueAt)}. Kami akan mengirim pengingat WhatsApp otomatis sebelum jatuh tempo.`;

  const notif = buildNotification(
    loan,
    member,
    book,
    'borrow_confirmation',
    confirmMsg
  );

  const next: LibrarySnapshot = {
    ...current,
    books,
    loans: [loan, ...current.loans],
    notifications: [notif, ...current.notifications].slice(0, 40),
  };
  saveLocalSnapshot(next);
  return { snapshot: next, loan, book };
}

export function mutateLocalReturnLoan(
  current: LibrarySnapshot,
  input: { ticketOrBookQr: string; memberId?: string }
): { snapshot: LibrarySnapshot; loan: Loan; book: Book } {
  const code = input.ticketOrBookQr.trim().toUpperCase();
  const loans = current.loans.map((l) => ({ ...l }));
  const books = current.books.map((b) => ({ ...b }));

  let loan = loans.find(
    (l) =>
      l.status === 'active' &&
      (l.id.toUpperCase() === code || l.ticketQr.toUpperCase() === code)
  );

  if (!loan) {
    const bookByQr = books.find(
      (b) => b.qrCode.toUpperCase() === code || b.id.toUpperCase() === code
    );
    if (bookByQr) {
      loan = loans.find(
        (l) =>
          l.status === 'active' &&
          l.bookId === bookByQr.id &&
          (!input.memberId || l.memberId === input.memberId)
      );
    }
  }

  if (!loan) {
    throw new Error('Transaksi aktif dengan kode QR tersebut tidak ditemukan.');
  }

  const book = books.find((b) => b.id === loan!.bookId);
  if (!book) {
    throw new Error('Data buku tidak ditemukan.');
  }

  const { fineAmount } = computeLocalLoanFine(loan);
  loan.fineAmount = fineAmount;
  loan.status = 'returned';
  loan.returnedAt = new Date().toISOString();

  if (loan.type === 'take_home') {
    book.borrowedCopies = Math.max(0, book.borrowedCopies - 1);
  } else {
    book.readingOnSiteCopies = Math.max(0, book.readingOnSiteCopies - 1);
  }

  const notifications = [...current.notifications];
  const member = current.members.find((m) => m.id === loan!.memberId);
  if (member) {
    const fineText =
      fineAmount > 0
        ? ` Tercatat denda keterlambatan ${formatRupiah(fineAmount)} (${loan.finePaid ? 'Sudah Lunas' : 'Menunggu Pelunasan'}).`
        : ' Tidak ada denda keterlambatan.';
    const receiptMsg = `Terima kasih ${member.name}! Buku "${book.title}" (Tiket ${loan.ticketQr}) telah dikembalikan.${fineText} Stok buku kini tersedia kembali secara real-time di readerspot.`;
    notifications.unshift(
      buildNotification(loan, member, book, 'return_receipt', receiptMsg)
    );
  }

  const next: LibrarySnapshot = {
    ...current,
    books,
    loans,
    notifications: notifications.slice(0, 40),
  };
  saveLocalSnapshot(next);
  return { snapshot: next, loan, book };
}

export function mutateLocalSimulateDays(
  current: LibrarySnapshot,
  loanId: string,
  daysToAdd: number
): LibrarySnapshot {
  const loans = current.loans.map((l) =>
    l.id === loanId && l.status === 'active'
      ? { ...l, simulatedDaysOffset: l.simulatedDaysOffset + daysToAdd }
      : { ...l }
  );
  return syncLocalFinesAndReminders({ ...current, loans });
}

export function mutateLocalPayFine(
  current: LibrarySnapshot,
  loanId: string
): LibrarySnapshot {
  const loans = current.loans.map((l) =>
    l.id === loanId ? { ...l, finePaid: true } : { ...l }
  );
  const next = { ...current, loans };
  saveLocalSnapshot(next);
  return next;
}

export function mutateLocalCheckReminders(
  current: LibrarySnapshot
): LibrarySnapshot {
  return syncLocalFinesAndReminders(current);
}
