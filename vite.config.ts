import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {defineConfig, type Plugin} from 'vite';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

function normalizeBasePath(raw?: string): string {
  const value = (raw || '/').trim();
  const withLeading = value.startsWith('/') ? value : `/${value}`;
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
}

function collectFilesRecursively(dir: string, rootDir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, {withFileTypes: true});
  const results: string[] = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFilesRecursively(fullPath, rootDir));
    } else {
      const rel = path.relative(rootDir, fullPath).split(path.sep).join('/');
      results.push(rel);
    }
  }
  return results;
}

function createManifestObject(basePath: string) {
  return {
    id: basePath,
    name: 'Biblioteca by XivIoT',
    short_name: 'Biblioteca by XivIoT',
    description:
      'Organiza y cataloga tu colección personal de libros, escanea códigos ISBN y controla tus préstamos 100% offline con Biblioteca by XivIoT.',
    lang: 'es-ES',
    dir: 'ltr',
    start_url: basePath,
    scope: basePath,
    display: 'standalone',
    orientation: 'portrait-primary',
    theme_color: '#000000',
    background_color: '#000000',
    categories: ['books', 'utilities', 'productivity'],
    icons: [
      {
        src: `${basePath}pwa-192x192.png`,
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: `${basePath}pwa-512x512.png`,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: `${basePath}pwa-maskable-512x512.png`,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}

function bibliotecaPwaPlugin(basePath: string): Plugin {
  const buildVersion = `v${Date.now()}`;

  return {
    name: 'biblioteca-pwa-github-pages',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const urlPath = (req.url || '').split('?')[0];
        if (urlPath === `${basePath}manifest.webmanifest` || urlPath === '/manifest.webmanifest') {
          res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
          res.end(JSON.stringify(createManifestObject(basePath), null, 2));
          return;
        }
        if (urlPath === `${basePath}sw.js` || urlPath === '/sw.js') {
          const swPath = path.resolve(rootDir, 'public/sw.js');
          if (fs.existsSync(swPath)) {
            const raw = fs.readFileSync(swPath, 'utf-8');
            const injected = raw
              .replace(/__BASE_PATH__/g, basePath)
              .replace(/__BUILD_VERSION__/g, 'dev')
              .replace(/__PRECACHE_URLS__/g, JSON.stringify([basePath, `${basePath}manifest.webmanifest`]));
            res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
            res.end(injected);
            return;
          }
        }
        next();
      });
    },
    closeBundle(error?: Error) {
      if (error) return;
      const distDir = path.resolve(rootDir, 'dist');
      if (!fs.existsSync(distDir)) return;

      // 1. Write dynamic manifest.webmanifest
      const manifestPath = path.join(distDir, 'manifest.webmanifest');
      fs.writeFileSync(manifestPath, JSON.stringify(createManifestObject(basePath), null, 2), 'utf-8');

      // 2. Collect real precache URLs from dist/
      const allDistFiles = collectFilesRecursively(distDir, distDir);
      const ignored = new Set(['sw.js', 'robots.txt', 'sitemap.xml']);
      const precacheUrls = new Set<string>([basePath]);
      for (const rel of allDistFiles) {
        if (ignored.has(rel)) continue;
        if (rel.endsWith('.map')) continue;
        precacheUrls.add(`${basePath}${rel}`);
      }

      // 3. Inject __BASE_PATH__, __PRECACHE_URLS__, __BUILD_VERSION__ into dist/sw.js
      const distSwPath = path.join(distDir, 'sw.js');
      if (fs.existsSync(distSwPath)) {
        const rawSw = fs.readFileSync(distSwPath, 'utf-8');
        const compiledSw = rawSw
          .replace(/__BASE_PATH__/g, basePath)
          .replace(/__BUILD_VERSION__/g, buildVersion)
          .replace(/__PRECACHE_URLS__/g, JSON.stringify(Array.from(precacheUrls)));
        fs.writeFileSync(distSwPath, compiledSw, 'utf-8');
      }
    },
  };
}

export default defineConfig(() => {
  const basePath = normalizeBasePath(process.env.VITE_BASE_PATH);

  return {
    base: basePath,
    plugins: [
      react(),
      tailwindcss(),
      bibliotecaPwaPlugin(basePath),
      // Copies src/assets into dist/ if present
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(rootDir, 'dist');
          const srcAssets = path.resolve(rootDir, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(rootDir, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
