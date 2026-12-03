import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const OPEN_LIBRARY_ORIGIN = 'https://openlibrary.org';

async function proxyOpenLibraryJson(targetUrl: string, res: Response) {
  try {
    const upstream = await fetch(targetUrl, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'BibliotecaByXivIoT/1.0',
      },
    });

    if (!upstream.ok) {
      res.status(upstream.status).json({ error: 'Open Library request failed' });
      return;
    }

    const data = await upstream.json();
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.json(data);
  } catch {
    res.status(502).json({ error: 'Unable to reach Open Library' });
  }
}

async function startServer() {
  const app = express();

  app.get('/api/books/isbn/:isbn', async (req: Request, res: Response) => {
    const rawIsbn = String(req.params.isbn || '').replace(/[^0-9Xx]/g, '').toUpperCase();
    if (!rawIsbn || (rawIsbn.length !== 10 && rawIsbn.length !== 13)) {
      res.status(400).json({ error: 'Invalid ISBN format' });
      return;
    }
    await proxyOpenLibraryJson(`${OPEN_LIBRARY_ORIGIN}/isbn/${encodeURIComponent(rawIsbn)}.json`, res);
  });

  app.get('/api/books/bibkeys/:isbn', async (req: Request, res: Response) => {
    const rawIsbn = String(req.params.isbn || '').replace(/[^0-9Xx]/g, '').toUpperCase();
    if (!rawIsbn || (rawIsbn.length !== 10 && rawIsbn.length !== 13)) {
      res.status(400).json({ error: 'Invalid ISBN format' });
      return;
    }
    await proxyOpenLibraryJson(
      `${OPEN_LIBRARY_ORIGIN}/api/books?bibkeys=ISBN:${encodeURIComponent(rawIsbn)}&format=json&jscmd=data`,
      res
    );
  });

  app.get('/api/books/search', async (req: Request, res: Response) => {
    const q = String(req.query.q || '').trim();
    if (!q) {
      res.status(400).json({ error: 'Missing query parameter q' });
      return;
    }
    const targetUrl = `${OPEN_LIBRARY_ORIGIN}/search.json?q=${encodeURIComponent(
      q
    )}&fields=key,title,author_name,first_publish_year,isbn,cover_i,number_of_pages_median,publisher&limit=20`;
    await proxyOpenLibraryJson(targetUrl, res);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Biblioteca by XivIoT server listening on http://localhost:${PORT}`);
  });
}

void startServer();
