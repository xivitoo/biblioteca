import type { Book } from '../types/book';

const DB_NAME = 'biblioteca_xiviot_db';
const DB_VERSION = 1;
const BOOKS_STORE = 'books';
const COVERS_STORE = 'covers';

interface StoredCover {
  bookId: string;
  blob: Blob;
  updatedAt: number;
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(BOOKS_STORE)) {
        const store = db.createObjectStore(BOOKS_STORE, { keyPath: 'id' });
        store.createIndex('updatedAt', 'updatedAt', { unique: false });
        store.createIndex('status', 'status', { unique: false });
        store.createIndex('isbn', 'isbn', { unique: false });
      }
      if (!db.objectStoreNames.contains(COVERS_STORE)) {
        db.createObjectStore(COVERS_STORE, { keyPath: 'bookId' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      dbPromise = null;
      reject(request.error || new Error('No se pudo abrir IndexedDB'));
    };
  });

  return dbPromise;
}

export async function getAllBooks(): Promise<Book[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(BOOKS_STORE, 'readonly');
    const store = tx.objectStore(BOOKS_STORE);
    const request = store.getAll();
    request.onsuccess = () => resolve((request.result as Book[]) || []);
    request.onerror = () => reject(request.error);
  });
}

export async function saveBook(book: Book): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(BOOKS_STORE, 'readwrite');
    tx.objectStore(BOOKS_STORE).put(book);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteBook(bookId: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([BOOKS_STORE, COVERS_STORE], 'readwrite');
    tx.objectStore(BOOKS_STORE).delete(bookId);
    tx.objectStore(COVERS_STORE).delete(bookId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function saveCoverBlob(bookId: string, blob: Blob): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(COVERS_STORE, 'readwrite');
    const record: StoredCover = {
      bookId,
      blob,
      updatedAt: Date.now(),
    };
    tx.objectStore(COVERS_STORE).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getCoverBlob(bookId: string): Promise<Blob | null> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(COVERS_STORE, 'readonly');
    const request = tx.objectStore(COVERS_STORE).get(bookId);
    request.onsuccess = () => {
      const result = request.result as StoredCover | undefined;
      resolve(result?.blob ?? null);
    };
    request.onerror = () => reject(request.error);
  });
}

export async function deleteCoverBlob(bookId: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(COVERS_STORE, 'readwrite');
    tx.objectStore(COVERS_STORE).delete(bookId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

interface ExportPayload {
  app: 'Biblioteca by XivIoT';
  version: 1;
  exportedAt: string;
  books: Book[];
}

export async function exportLibraryJson(): Promise<string> {
  const books = await getAllBooks();
  const cleanBooks = books.map((book) => ({
    ...book,
    hasOfflineCover: false,
  }));
  const payload: ExportPayload = {
    app: 'Biblioteca by XivIoT',
    version: 1,
    exportedAt: new Date().toISOString(),
    books: cleanBooks,
  };
  return JSON.stringify(payload, null, 2);
}

function sanitizeImportedBook(raw: unknown): Book | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Record<string, unknown>;
  const title = typeof item.title === 'string' ? item.title.trim() : '';
  if (!title) return null;

  const statusRaw = item.status;
  const status =
    statusRaw === 'pendiente' || statusRaw === 'leyendo' || statusRaw === 'leido' ? statusRaw : 'pendiente';

  const authors = Array.isArray(item.authors)
    ? item.authors.filter((a): a is string => typeof a === 'string' && a.trim().length > 0)
    : [];

  let loan: Book['loan'] = null;
  if (item.loan && typeof item.loan === 'object') {
    const l = item.loan as Record<string, unknown>;
    if (typeof l.borrower === 'string' && l.borrower.trim()) {
      loan = {
        borrower: l.borrower.trim(),
        loanDate:
          typeof l.loanDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(l.loanDate)
            ? l.loanDate
            : new Date().toISOString().slice(0, 10),
      };
    }
  }

  return {
    id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : crypto.randomUUID(),
    title,
    authors: authors.length > 0 ? authors : ['Autor desconocido'],
    isbn: typeof item.isbn === 'string' ? item.isbn.trim() || undefined : undefined,
    publisher: typeof item.publisher === 'string' ? item.publisher.trim() || undefined : undefined,
    publishYear: typeof item.publishYear === 'number' && Number.isFinite(item.publishYear) ? item.publishYear : undefined,
    pageCount: typeof item.pageCount === 'number' && Number.isFinite(item.pageCount) ? item.pageCount : undefined,
    currentPage: typeof item.currentPage === 'number' && Number.isFinite(item.currentPage) ? item.currentPage : undefined,
    readDate: typeof item.readDate === 'string' ? item.readDate : undefined,
    description: typeof item.description === 'string' ? item.description.trim() || undefined : undefined,
    coverUrl: typeof item.coverUrl === 'string' ? item.coverUrl.trim() || undefined : undefined,
    hasOfflineCover: false,
    status,
    rating: typeof item.rating === 'number' ? Math.max(0, Math.min(5, Math.round(item.rating))) : 0,
    notes: typeof item.notes === 'string' ? item.notes : '',
    loan,
    openLibraryKey: typeof item.openLibraryKey === 'string' ? item.openLibraryKey : undefined,
    createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
    updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : Date.now(),
  };
}

export async function importLibraryJson(jsonString: string): Promise<{ added: number; updated: number }> {
  const parsed: unknown = JSON.parse(jsonString);
  let rawList: unknown[] = [];

  if (Array.isArray(parsed)) {
    rawList = parsed;
  } else if (parsed && typeof parsed === 'object' && Array.isArray((parsed as { books?: unknown }).books)) {
    rawList = (parsed as { books: unknown[] }).books;
  } else {
    throw new Error('Formato de copia de seguridad no válido.');
  }

  const existing = await getAllBooks();
  const existingIds = new Set(existing.map((b) => b.id));

  let added = 0;
  let updated = 0;

  for (const rawItem of rawList) {
    const book = sanitizeImportedBook(rawItem);
    if (!book) continue;
    if (existingIds.has(book.id)) {
      updated += 1;
    } else {
      added += 1;
    }
    await saveBook(book);
  }

  return { added, updated };
}
