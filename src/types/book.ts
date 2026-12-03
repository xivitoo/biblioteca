export type ReadingStatus = 'pendiente' | 'leyendo' | 'leido';

export type LibraryFilter = 'todos' | ReadingStatus | 'prestados';

export type SortOrder = 'recientes' | 'titulo' | 'puntuacion' | 'antiguos';

export type AppTab = 'biblioteca' | 'anadir' | 'prestamos';

export interface LoanInfo {
  borrower: string;
  loanDate: string; // YYYY-MM-DD
}

export interface Book {
  id: string;
  title: string;
  authors: string[];
  isbn?: string;
  publisher?: string;
  publishYear?: number;
  pageCount?: number;
  currentPage?: number;
  readDate?: string;
  description?: string;
  coverUrl?: string;
  hasOfflineCover?: boolean;
  status: ReadingStatus;
  rating: number;
  notes: string;
  loan: LoanInfo | null;
  openLibraryKey?: string;
  createdAt: number;
  updatedAt: number;
}

export interface BookDraft {
  title: string;
  authors: string[];
  isbn?: string;
  publisher?: string;
  publishYear?: number;
  pageCount?: number;
  description?: string;
  coverUrl?: string;
  openLibraryKey?: string;
}

export interface OpenLibrarySearchHit {
  key: string;
  title: string;
  authors: string[];
  publishYear?: number;
  isbn?: string;
  coverId?: number;
  coverUrl?: string;
  pageCount?: number;
  publisher?: string;
}
