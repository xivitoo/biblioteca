import type { BookDraft, OpenLibrarySearchHit } from '../types/book';

const OPEN_LIBRARY_ORIGIN = 'https://openlibrary.org';
const COVERS_ORIGIN = 'https://covers.openlibrary.org';

const PROXY_URL = (import.meta.env.VITE_LIBRARY_PROXY_URL || '').trim().replace(/\/+$/, '');

export function cleanIsbn(raw: string): string {
  return raw.replace(/[^0-9Xx]/g, '').toUpperCase();
}

export function isValidIsbn(raw: string): boolean {
  const code = cleanIsbn(raw);
  if (code.length === 10) {
    let sum = 0;
    for (let i = 0; i < 9; i++) {
      const digit = Number(code[i]);
      if (Number.isNaN(digit)) return false;
      sum += digit * (10 - i);
    }
    const last = code[9] === 'X' ? 10 : Number(code[9]);
    if (Number.isNaN(last)) return false;
    return (sum + last) % 11 === 0;
  }
  if (code.length === 13) {
    let sum = 0;
    for (let i = 0; i < 13; i++) {
      const digit = Number(code[i]);
      if (Number.isNaN(digit)) return false;
      sum += digit * (i % 2 === 0 ? 1 : 3);
    }
    return sum % 10 === 0;
  }
  return false;
}

async function fetchJsonWithFallback<T>(pathAndQuery: string, localApiPath?: string): Promise<T | null> {
  const candidates: string[] = [];

  if (PROXY_URL) {
    candidates.push(`${PROXY_URL}?url=${encodeURIComponent(`${OPEN_LIBRARY_ORIGIN}${pathAndQuery}`)}`);
  }

  // Local Express proxy (/api/books/*) when available on dev/node server
  if (localApiPath && typeof window !== 'undefined') {
    const isLocalHost =
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1' ||
      window.location.hostname.includes('run.app');
    if (isLocalHost) {
      candidates.push(`${import.meta.env.BASE_URL}${localApiPath.replace(/^\/+/, '')}`.replace(/\/+/g, '/'));
    }
  }

  candidates.push(`${OPEN_LIBRARY_ORIGIN}${pathAndQuery}`);

  for (const url of candidates) {
    try {
      const response = await fetch(url, {
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) continue;
      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json') && !contentType.includes('text/plain')) continue;
      return (await response.json()) as T;
    } catch {
      // Try next candidate
    }
  }

  return null;
}

function extractDescription(raw: unknown): string | undefined {
  if (!raw) return undefined;
  if (typeof raw === 'string') return raw.trim() || undefined;
  if (typeof raw === 'object' && 'value' in raw && typeof (raw as { value: unknown }).value === 'string') {
    return (raw as { value: string }).value.trim() || undefined;
  }
  return undefined;
}

function parseYear(raw?: string | number): number | undefined {
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (typeof raw !== 'string') return undefined;
  const match = raw.match(/\b(1[4-9]\d{2}|20\d{2})\b/);
  return match ? Number(match[1]) : undefined;
}

interface EditionResponse {
  title?: string;
  subtitle?: string;
  publishers?: string[];
  publish_date?: string;
  number_of_pages?: number;
  covers?: number[];
  description?: unknown;
  works?: Array<{ key: string }>;
  authors?: Array<{ key: string }>;
}

interface WorkResponse {
  title?: string;
  description?: unknown;
  covers?: number[];
  authors?: Array<{ author?: { key: string } }>;
}

interface BooksDataEntry {
  title?: string;
  authors?: Array<{ name?: string }>;
  publishers?: Array<{ name?: string }>;
  publish_date?: string;
  number_of_pages?: number;
  cover?: { medium?: string; large?: string; small?: string };
  excerpts?: Array<{ text?: string }>;
}

export async function lookupBookByIsbn(rawIsbn: string): Promise<BookDraft | null> {
  const isbn = cleanIsbn(rawIsbn);
  if (!isbn) return null;

  const [edition, booksDataMap] = await Promise.all([
    fetchJsonWithFallback<EditionResponse>(`/isbn/${encodeURIComponent(isbn)}.json`, `/api/books/isbn/${encodeURIComponent(isbn)}`),
    fetchJsonWithFallback<Record<string, BooksDataEntry>>(
      `/api/books?bibkeys=ISBN:${encodeURIComponent(isbn)}&format=json&jscmd=data`,
      `/api/books/bibkeys/${encodeURIComponent(isbn)}`
    ),
  ]);

  const dataEntry = booksDataMap?.[`ISBN:${isbn}`];
  if (!edition && !dataEntry) {
    return null;
  }

  let work: WorkResponse | null = null;
  const workKey = edition?.works?.[0]?.key;
  if (workKey) {
    work = await fetchJsonWithFallback<WorkResponse>(`${workKey}.json`);
  }

  let authorNames: string[] = [];
  if (dataEntry?.authors && dataEntry.authors.length > 0) {
    authorNames = dataEntry.authors.map((a) => a.name?.trim()).filter((n): n is string => Boolean(n));
  } else if (edition?.authors && edition.authors.length > 0) {
    const fetchedAuthors = await Promise.all(
      edition.authors.slice(0, 4).map((a) => fetchJsonWithFallback<{ name?: string }>(`${a.key}.json`))
    );
    authorNames = fetchedAuthors.map((a) => a?.name?.trim()).filter((n): n is string => Boolean(n));
  }

  const titleBase = edition?.title || dataEntry?.title || work?.title;
  if (!titleBase) return null;

  const fullTitle = edition?.subtitle ? `${titleBase}: ${edition.subtitle}` : titleBase;
  const coverId = edition?.covers?.find((id) => id > 0) ?? work?.covers?.find((id) => id > 0);
  const coverUrl =
    (coverId ? `${COVERS_ORIGIN}/b/id/${coverId}-M.jpg` : undefined) ||
    dataEntry?.cover?.medium ||
    dataEntry?.cover?.large ||
    `${COVERS_ORIGIN}/b/isbn/${isbn}-M.jpg?default=false`;

  const description =
    extractDescription(edition?.description) ||
    extractDescription(work?.description) ||
    dataEntry?.excerpts?.[0]?.text;

  const publisher = edition?.publishers?.[0] || dataEntry?.publishers?.[0]?.name;
  const publishYear = parseYear(edition?.publish_date || dataEntry?.publish_date);
  const pageCount = edition?.number_of_pages || dataEntry?.number_of_pages;

  return {
    title: fullTitle.trim(),
    authors: authorNames.length > 0 ? authorNames : ['Autor desconocido'],
    isbn,
    publisher,
    publishYear,
    pageCount,
    description,
    coverUrl,
    openLibraryKey: workKey,
  };
}

interface SearchDoc {
  key: string;
  title?: string;
  author_name?: string[];
  first_publish_year?: number;
  isbn?: string[];
  cover_i?: number;
  number_of_pages_median?: number;
  publisher?: string[];
}

export async function searchOpenLibrary(query: string): Promise<OpenLibrarySearchHit[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const pathAndQuery = `/search.json?q=${encodeURIComponent(trimmed)}&fields=key,title,author_name,first_publish_year,isbn,cover_i,number_of_pages_median,publisher&limit=20`;
  const data = await fetchJsonWithFallback<{ docs?: SearchDoc[] }>(
    pathAndQuery,
    `/api/books/search?q=${encodeURIComponent(trimmed)}`
  );

  if (!data?.docs) return [];

  return data.docs
    .filter((doc) => Boolean(doc.title))
    .map((doc) => {
      const preferredIsbn =
        doc.isbn?.find((code) => code.length === 13) || doc.isbn?.find((code) => code.length === 10) || doc.isbn?.[0];
      const coverId = doc.cover_i;
      const coverUrl = coverId
        ? `${COVERS_ORIGIN}/b/id/${coverId}-M.jpg`
        : preferredIsbn
          ? `${COVERS_ORIGIN}/b/isbn/${preferredIsbn}-M.jpg?default=false`
          : undefined;

      return {
        key: doc.key,
        title: doc.title!.trim(),
        authors: doc.author_name && doc.author_name.length > 0 ? doc.author_name : ['Autor desconocido'],
        publishYear: doc.first_publish_year,
        isbn: preferredIsbn,
        coverId,
        coverUrl,
        pageCount: doc.number_of_pages_median,
        publisher: doc.publisher?.[0],
      };
    });
}

export async function fetchCoverBlob(coverUrl: string): Promise<Blob | null> {
  if (!coverUrl) return null;

  const candidates: string[] = [];
  if (PROXY_URL) {
    candidates.push(`${PROXY_URL}?url=${encodeURIComponent(coverUrl)}`);
  }
  candidates.push(coverUrl);

  for (const url of candidates) {
    try {
      const response = await fetch(url, { mode: 'cors' });
      if (!response.ok) continue;
      const blob = await response.blob();
      if (blob.size > 100 && blob.type.startsWith('image/')) {
        return blob;
      }
    } catch {
      // Continue to next candidate
    }
  }

  return null;
}
