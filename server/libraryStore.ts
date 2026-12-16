import fs from 'fs';
import path from 'path';
import type { Response } from 'express';
import { INITIAL_BOOKS } from '../src/shared/ddcCatalog';
import type {
  Book,
  LibrarySnapshot,
  Loan,
  LoanType,
  Member,
  MemberAvatarConfig,
  NotificationTriggerType,
  WhatsAppNotification,
} from '../src/shared/types';

export const FINE_RATE_PER_DAY = 2000;
export const ONSITE_OVERDUE_FLAT_FINE = 5000;

interface DatabaseState {
  books: Book[];
  members: Member[];
  loans: Loan[];
  notifications: WhatsAppNotification[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'readerspot-db.json');

const sseClients = new Set<Response>();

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

function createSeedState(): DatabaseState {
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

  // Seed books aligned with initial active loans
  const books: Book[] = INITIAL_BOOKS.map((b) => ({
    ...b,
    borrowedCopies: 0,
    readingOnSiteCopies: 0,
  }));

  const loans: Loan[] = [
    {
      id: 'loan-seed-1',
      ticketQr: 'RSP-TX-1041',
      bookId: 'bk-02', // Filosofi Teras
      memberId: 'mem-1',
      type: 'take_home',
      status: 'active',
      borrowedAt: new Date(now - 6 * dayMs).toISOString(),
      dueAt: new Date(now + 1 * dayMs).toISOString(), // Due tomorrow (triggers H-1 WA reminder)
      returnedAt: null,
      simulatedDaysOffset: 0,
      fineAmount: 0,
      finePaid: false,
    },
    {
      id: 'loan-seed-2',
      ticketQr: 'RSP-TX-1042',
      bookId: 'bk-01', // Laut Bercerita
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
      bookId: 'bk-04', // Psikologi Uang
      memberId: 'mem-2',
      type: 'take_home',
      status: 'active',
      borrowedAt: new Date(now - 10 * dayMs).toISOString(),
      dueAt: new Date(now - 3 * dayMs).toISOString(), // 3 days overdue -> Rp 6.000 fine
      returnedAt: null,
      simulatedDaysOffset: 0,
      fineAmount: 3 * FINE_RATE_PER_DAY,
      finePaid: false,
    },
  ];

  // Recompute book counts from active loans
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

  return { books, members, loans, notifications };
}

function loadState(): DatabaseState {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_FILE)) {
      const seed = createSeedState();
      fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), 'utf-8');
      return seed;
    }
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as DatabaseState;
    if (!Array.isArray(parsed.books) || !Array.isArray(parsed.members)) {
      throw new Error('Invalid DB structure');
    }
    // Keep visual cover metadata aligned with latest INITIAL_BOOKS palette
    for (const book of parsed.books) {
      const latest = INITIAL_BOOKS.find((b) => b.id === book.id);
      if (latest) {
        book.coverColor = latest.coverColor;
        book.coverMotif = latest.coverMotif;
      }
    }
    return parsed;
  } catch {
    const seed = createSeedState();
    fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), 'utf-8');
    return seed;
  }
}

let state: DatabaseState = loadState();

function persistState(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(state, null, 2), 'utf-8');
}

export function computeLoanFine(loan: Loan, referenceNow = Date.now()): {
  overdueDays: number;
  fineAmount: number;
  isDueSoon: boolean;
} {
  if (loan.status === 'returned') {
    return { overdueDays: 0, fineAmount: loan.fineAmount, isDueSoon: false };
  }

  const effectiveNow = referenceNow + loan.simulatedDaysOffset * 24 * 60 * 60 * 1000;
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

  // take_home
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

function syncDynamicFinesAndReminders(): WhatsAppNotification[] {
  const newlyCreated: WhatsAppNotification[] = [];
  const now = Date.now();

  for (const loan of state.loans) {
    if (loan.status !== 'active') continue;
    const { overdueDays, fineAmount, isDueSoon } = computeLoanFine(loan, now);
    loan.fineAmount = fineAmount;

    const member = state.members.find((m) => m.id === loan.memberId);
    const book = state.books.find((b) => b.id === loan.bookId);
    if (!member || !book) continue;

    if (overdueDays > 0) {
      const alreadyNotified = state.notifications.some(
        (n) =>
          n.loanId === loan.id &&
          n.triggerType === 'overdue_fine' &&
          n.message.includes(formatRupiah(fineAmount))
      );
      if (!alreadyNotified) {
        const msg =
          loan.type === 'read_onsite'
            ? `Halo ${member.name}, sesi Baca di Tempat untuk buku "${book.title}" (Tiket ${loan.ticketQr}) melewati batas waktu hari ini. Denda keterlambatan otomatis: ${formatRupiah(fineAmount)}. Mohon segera scan QR pengembalian di meja readerspot.`
            : `Halo ${member.name}, buku "${book.title}" (Tiket ${loan.ticketQr}) terlambat ${overdueDays} hari dari tenggat ${formatTanggalId(loan.dueAt)}. Denda otomatis tercatat: ${formatRupiah(fineAmount)}. Segera kembalikan melalui scan QR readerspot ya.`;
        const notif = createNotificationRecord(loan, member, book, 'overdue_fine', msg);
        state.notifications.unshift(notif);
        newlyCreated.push(notif);
      }
    } else if (isDueSoon) {
      const alreadyNotified = state.notifications.some(
        (n) => n.loanId === loan.id && n.triggerType === 'due_soon_h1'
      );
      if (!alreadyNotified) {
        const msg =
          loan.type === 'read_onsite'
            ? `Halo ${member.name}, sesi Baca di Tempat untuk "${book.title}" akan berakhir kurang dari 1 jam lagi. Scan QR saat selesai membaca agar buku tersedia kembali untuk pemustaka lain.`
            : `Halo ${member.name}! Pengingat otomatis readerspot: buku "${book.title}" (Tiket ${loan.ticketQr}) jatuh tempo pada ${formatTanggalId(loan.dueAt)}. Kembalikan tepat waktu agar terbebas dari denda Rp 2.000/hari.`;
        const notif = createNotificationRecord(loan, member, book, 'due_soon_h1', msg);
        state.notifications.unshift(notif);
        newlyCreated.push(notif);
      }
    }
  }

  return newlyCreated;
}

function createNotificationRecord(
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

export function getSnapshot(): LibrarySnapshot {
  const created = syncDynamicFinesAndReminders();
  if (created.length > 0) {
    persistState();
  }
  return {
    books: state.books,
    members: state.members,
    loans: state.loans,
    notifications: state.notifications.slice(0, 40),
    serverTime: new Date().toISOString(),
    fineRatePerDay: FINE_RATE_PER_DAY,
    onsiteOverdueFlatFine: ONSITE_OVERDUE_FLAT_FINE,
  };
}

export function registerSseClient(res: Response): void {
  sseClients.add(res);
  const snapshot = getSnapshot();
  try {
    res.write(`data: ${JSON.stringify({ type: 'snapshot', payload: snapshot })}\n\n`);
  } catch {
    sseClients.delete(res);
  }
}

export function unregisterSseClient(res: Response): void {
  sseClients.delete(res);
}

export function broadcastSnapshot(): void {
  const snapshot = getSnapshot();
  const payload = `data: ${JSON.stringify({ type: 'snapshot', payload: snapshot })}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(payload);
    } catch {
      sseClients.delete(client);
    }
  }
}

export function registerMember(input: {
  name: string;
  whatsapp: string;
  avatar: MemberAvatarConfig;
}): Member {
  const cleanName = input.name.trim();
  const normalizedWa = normalizeWhatsapp(input.whatsapp);
  if (cleanName.length < 2) {
    throw new Error('Nama minimal 2 karakter.');
  }
  if (normalizedWa.length < 9) {
    throw new Error('Nomor WhatsApp tidak valid (minimal 9 digit).');
  }

  const nextNum = String(state.members.length + 1).padStart(3, '0');
  const member: Member = {
    id: `mem-${Date.now().toString(36)}`,
    memberCode: `RS-2026-${nextNum}`,
    name: cleanName,
    whatsapp: normalizedWa,
    avatar: input.avatar,
    createdAt: new Date().toISOString(),
  };

  state.members.unshift(member);
  persistState();
  broadcastSnapshot();
  return member;
}

export function updateMemberProfile(
  memberId: string,
  patch: { name?: string; whatsapp?: string; avatar?: MemberAvatarConfig }
): Member {
  const member = state.members.find((m) => m.id === memberId);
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
  persistState();
  broadcastSnapshot();
  return member;
}

export function createQrLoan(input: {
  bookIdentifier: string;
  memberId: string;
  type: LoanType;
}): { loan: Loan; book: Book } {
  const book = state.books.find(
    (b) =>
      b.id === input.bookIdentifier ||
      b.qrCode.toUpperCase() === input.bookIdentifier.trim().toUpperCase()
  );
  if (!book) {
    throw new Error('Buku dengan kode QR tersebut tidak ditemukan di katalog.');
  }

  const member = state.members.find((m) => m.id === input.memberId);
  if (!member) {
    throw new Error('Silakan daftar atau pilih profil anggota terlebih dahulu.');
  }

  const available = book.totalCopies - book.borrowedCopies - book.readingOnSiteCopies;
  if (available <= 0) {
    throw new Error(
      `Semua eksemplar "${book.title}" sedang dipinjam atau dibaca di tempat.`
    );
  }

  const alreadyHolding = state.loans.some(
    (l) => l.bookId === book.id && l.memberId === member.id && l.status === 'active'
  );
  if (alreadyHolding) {
    throw new Error(
      `${member.name} masih memiliki transaksi aktif untuk buku "${book.title}".`
    );
  }

  const now = Date.now();
  const dueAt =
    input.type === 'read_onsite'
      ? new Date(now + 4 * 60 * 60 * 1000).toISOString() // 4 jam baca di tempat
      : new Date(now + 7 * 24 * 60 * 60 * 1000).toISOString(); // 7 hari bawa pulang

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

  state.loans.unshift(loan);

  const confirmMsg =
    input.type === 'read_onsite'
      ? `Halo ${member.name}, sesi Baca di Tempat untuk "${book.title}" aktif (Tiket ${loan.ticketQr}). Status buku telah diperbarui real-time. Jangan lupa scan QR saat selesai membaca.`
      : `Halo ${member.name}, peminjaman "${book.title}" berhasil (Tiket ${loan.ticketQr}). Batas kembali: ${formatTanggalId(dueAt)}. Kami akan mengirim pengingat WhatsApp otomatis sebelum jatuh tempo.`;

  const notif = createNotificationRecord(
    loan,
    member,
    book,
    'borrow_confirmation',
    confirmMsg
  );
  state.notifications.unshift(notif);

  persistState();
  broadcastSnapshot();
  return { loan, book };
}

export function returnQrLoan(input: {
  ticketOrBookQr: string;
  memberId?: string;
}): { loan: Loan; book: Book } {
  const code = input.ticketOrBookQr.trim().toUpperCase();
  let loan = state.loans.find(
    (l) => l.status === 'active' && (l.id.toUpperCase() === code || l.ticketQr.toUpperCase() === code)
  );

  if (!loan) {
    // Allow scanning the book's own QR code to return
    const bookByQr = state.books.find(
      (b) => b.qrCode.toUpperCase() === code || b.id.toUpperCase() === code
    );
    if (bookByQr) {
      loan = state.loans.find(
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

  const book = state.books.find((b) => b.id === loan!.bookId);
  if (!book) {
    throw new Error('Data buku tidak ditemukan.');
  }

  const { fineAmount } = computeLoanFine(loan);
  loan.fineAmount = fineAmount;
  loan.status = 'returned';
  loan.returnedAt = new Date().toISOString();

  if (loan.type === 'take_home') {
    book.borrowedCopies = Math.max(0, book.borrowedCopies - 1);
  } else {
    book.readingOnSiteCopies = Math.max(0, book.readingOnSiteCopies - 1);
  }

  const member = state.members.find((m) => m.id === loan!.memberId);
  if (member) {
    const fineText =
      fineAmount > 0
        ? ` Tercatat denda keterlambatan ${formatRupiah(fineAmount)} (${loan.finePaid ? 'Sudah Lunas' : 'Menunggu Pelunasan'}).`
        : ' Tidak ada denda keterlambatan.';
    const receiptMsg = `Terima kasih ${member.name}! Buku "${book.title}" (Tiket ${loan.ticketQr}) telah dikembalikan.${fineText} Stok buku kini tersedia kembali secara real-time di readerspot.`;
    const notif = createNotificationRecord(loan, member, book, 'return_receipt', receiptMsg);
    state.notifications.unshift(notif);
  }

  persistState();
  broadcastSnapshot();
  return { loan, book };
}

export function simulateLoanDays(loanId: string, daysToAdd: number): Loan {
  const loan = state.loans.find((l) => l.id === loanId);
  if (!loan || loan.status !== 'active') {
    throw new Error('Transaksi aktif tidak ditemukan.');
  }
  loan.simulatedDaysOffset += daysToAdd;
  syncDynamicFinesAndReminders();
  persistState();
  broadcastSnapshot();
  return loan;
}

export function payLoanFine(loanId: string): Loan {
  const loan = state.loans.find((l) => l.id === loanId);
  if (!loan) {
    throw new Error('Transaksi tidak ditemukan.');
  }
  loan.finePaid = true;
  persistState();
  broadcastSnapshot();
  return loan;
}

export function triggerReminderSweep(): WhatsAppNotification[] {
  const created = syncDynamicFinesAndReminders();
  persistState();
  broadcastSnapshot();
  return created;
}
