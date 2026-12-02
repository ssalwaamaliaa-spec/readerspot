export type AvatarAnimal =
  | 'cat'
  | 'fox'
  | 'owl'
  | 'rabbit'
  | 'bear'
  | 'panda'
  | 'shiba'
  | 'koala';

export type AvatarBgColor =
  | 'coral'
  | 'indigo'
  | 'emerald'
  | 'amber'
  | 'sky'
  | 'violet';

export type AvatarAccessory = 'none' | 'glasses' | 'beret' | 'scarf';

export interface MemberAvatarConfig {
  animal: AvatarAnimal;
  bg: AvatarBgColor;
  accessory: AvatarAccessory;
}

export interface Member {
  id: string;
  memberCode: string;
  name: string;
  whatsapp: string;
  avatar: MemberAvatarConfig;
  createdAt: string;
}

export interface DdcCategory {
  code: string;
  officialName: string;
  friendlyName: string;
  plainExplanation: string;
  examples: string[];
  accentHex: string;
}

export type BookMotif =
  | 'circuit'
  | 'mind'
  | 'lantern'
  | 'compass'
  | 'wave'
  | 'atom'
  | 'gear'
  | 'palette'
  | 'quill'
  | 'globe';

export interface Book {
  id: string;
  qrCode: string;
  ddcCode: string;
  ddcMainClass: string;
  title: string;
  author: string;
  publisher: string;
  year: number;
  pages: number;
  synopsis: string;
  keywords: string[];
  totalCopies: number;
  borrowedCopies: number;
  readingOnSiteCopies: number;
  borrowCount: number;
  coverColor: string;
  coverMotif: BookMotif;
}

export type LoanType = 'read_onsite' | 'take_home';
export type LoanStatus = 'active' | 'returned';

export interface Loan {
  id: string;
  ticketQr: string;
  bookId: string;
  memberId: string;
  type: LoanType;
  status: LoanStatus;
  borrowedAt: string;
  dueAt: string;
  returnedAt: string | null;
  simulatedDaysOffset: number;
  fineAmount: number;
  finePaid: boolean;
}

export type NotificationTriggerType =
  | 'borrow_confirmation'
  | 'due_soon_h1'
  | 'overdue_fine'
  | 'return_receipt';

export interface WhatsAppNotification {
  id: string;
  loanId: string;
  memberId: string;
  memberName: string;
  whatsappNumber: string;
  bookTitle: string;
  triggerType: NotificationTriggerType;
  message: string;
  status: 'sent_auto' | 'queued';
  channelInfo: string;
  createdAt: string;
}

export interface LibrarySnapshot {
  books: Book[];
  members: Member[];
  loans: Loan[];
  notifications: WhatsAppNotification[];
  serverTime: string;
  fineRatePerDay: number;
  onsiteOverdueFlatFine: number;
}

export interface AiCatalogMatch {
  bookId: string;
  similarityReason: string;
  matchLabel: string;
}

export interface AiFurtherIdea {
  title: string;
  author: string;
  ddcHint: string;
  reason: string;
}

export interface AiRecommendationResponse {
  sourceBookId: string;
  summaryReason: string;
  catalogMatches: AiCatalogMatch[];
  furtherReadingIdeas: AiFurtherIdea[];
}
