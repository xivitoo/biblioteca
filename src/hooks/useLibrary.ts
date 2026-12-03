import { useCallback, useEffect, useRef, useState } from 'react';
import {
  deleteBook,
  deleteCoverBlob,
  exportLibraryJson,
  getAllBooks,
  getCoverBlob,
  importLibraryJson,
  saveBook,
  saveCoverBlob,
} from '../services/db';
import { fetchCoverBlob } from '../services/openLibrary';
import type { Book, BookDraft, LoanInfo, ReadingStatus } from '../types/book';

export function useLibrary() {
  const [books, setBooks] = useState<Book[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [coverObjectUrls, setCoverObjectUrls] = useState<Record<string, string>>({});
  const objectUrlsRef = useRef<Record<string, string>>({});

  const loadCoversForBooks = useCallback(async (bookList: Book[]) => {
    const nextUrls: Record<string, string> = { ...objectUrlsRef.current };
    let changed = false;

    for (const book of bookList) {
      if (nextUrls[book.id]) continue;
      const blob = await getCoverBlob(book.id);
      if (blob) {
        nextUrls[book.id] = URL.createObjectURL(blob);
        changed = true;
      }
    }

    if (changed) {
      objectUrlsRef.current = nextUrls;
      setCoverObjectUrls(nextUrls);
    }
  }, []);

  const cacheCoverOffline = useCallback(async (book: Book) => {
    if (!book.coverUrl || !navigator.onLine) return;
    const existing = await getCoverBlob(book.id);
    if (existing) return;

    const blob = await fetchCoverBlob(book.coverUrl);
    if (!blob) return;

    await saveCoverBlob(book.id, blob);
    const url = URL.createObjectURL(blob);
    objectUrlsRef.current = { ...objectUrlsRef.current, [book.id]: url };
    setCoverObjectUrls({ ...objectUrlsRef.current });

    const updated: Book = { ...book, hasOfflineCover: true };
    await saveBook(updated);
    setBooks((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
  }, []);

  const refreshLibrary = useCallback(async () => {
    try {
      const list = await getAllBooks();
      list.sort((a, b) => b.createdAt - a.createdAt);
      setBooks(list);
      await loadCoversForBooks(list);

      // Background hydrate missing covers when online
      if (navigator.onLine) {
        for (const book of list) {
          if (book.coverUrl && !book.hasOfflineCover) {
            void cacheCoverOffline(book);
          }
        }
      }
    } finally {
      setIsLoading(false);
    }
  }, [cacheCoverOffline, loadCoversForBooks]);

  useEffect(() => {
    void refreshLibrary();
    return () => {
      Object.values(objectUrlsRef.current).forEach((url) => URL.revokeObjectURL(url));
    };
  }, [refreshLibrary]);

  const addBook = useCallback(
    async (draft: BookDraft, initialStatus: ReadingStatus = 'pendiente'): Promise<Book> => {
      const now = Date.now();
      const newBook: Book = {
        id: crypto.randomUUID(),
        title: draft.title.trim(),
        authors: draft.authors.length > 0 ? draft.authors : ['Autor desconocido'],
        isbn: draft.isbn?.trim() || undefined,
        publisher: draft.publisher?.trim() || undefined,
        publishYear: draft.publishYear,
        pageCount: draft.pageCount,
        description: draft.description?.trim() || undefined,
        coverUrl: draft.coverUrl?.trim() || undefined,
        hasOfflineCover: false,
        status: initialStatus,
        rating: 0,
        notes: '',
        loan: null,
        openLibraryKey: draft.openLibraryKey,
        createdAt: now,
        updatedAt: now,
      };

      await saveBook(newBook);
      setBooks((prev) => [newBook, ...prev]);

      if (newBook.coverUrl && navigator.onLine) {
        void cacheCoverOffline(newBook);
      }

      return newBook;
    },
    [cacheCoverOffline]
  );

  const updateBook = useCallback(
    async (bookId: string, patch: Partial<Book>): Promise<Book | null> => {
      const current = books.find((b) => b.id === bookId);
      if (!current) return null;

      const coverChanged = patch.coverUrl !== undefined && patch.coverUrl !== current.coverUrl;
      const updated: Book = {
        ...current,
        ...patch,
        hasOfflineCover: coverChanged ? false : patch.hasOfflineCover ?? current.hasOfflineCover,
        updatedAt: Date.now(),
      };

      await saveBook(updated);
      setBooks((prev) => prev.map((b) => (b.id === bookId ? updated : b)));

      if (coverChanged) {
        await deleteCoverBlob(bookId);
        if (objectUrlsRef.current[bookId]) {
          URL.revokeObjectURL(objectUrlsRef.current[bookId]);
          const copy = { ...objectUrlsRef.current };
          delete copy[bookId];
          objectUrlsRef.current = copy;
          setCoverObjectUrls(copy);
        }
        if (updated.coverUrl && navigator.onLine) {
          void cacheCoverOffline(updated);
        }
      }

      return updated;
    },
    [books, cacheCoverOffline]
  );

  const removeBook = useCallback(async (bookId: string) => {
    await deleteBook(bookId);
    if (objectUrlsRef.current[bookId]) {
      URL.revokeObjectURL(objectUrlsRef.current[bookId]);
      const copy = { ...objectUrlsRef.current };
      delete copy[bookId];
      objectUrlsRef.current = copy;
      setCoverObjectUrls(copy);
    }
    setBooks((prev) => prev.filter((b) => b.id !== bookId));
  }, []);

  const setBookLoan = useCallback(
    async (bookId: string, loan: LoanInfo | null) => {
      return updateBook(bookId, { loan });
    },
    [updateBook]
  );

  const exportBackup = useCallback(async () => {
    return exportLibraryJson();
  }, []);

  const importBackup = useCallback(
    async (jsonString: string) => {
      const result = await importLibraryJson(jsonString);
      await refreshLibrary();
      return result;
    },
    [refreshLibrary]
  );

  return {
    books,
    isLoading,
    coverObjectUrls,
    addBook,
    updateBook,
    removeBook,
    setBookLoan,
    exportBackup,
    importBackup,
  };
}
