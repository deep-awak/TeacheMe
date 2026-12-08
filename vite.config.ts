import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  const certificatePath = process.env.VITE_DEV_HTTPS_CERT;
  const privateKeyPath = process.env.VITE_DEV_HTTPS_KEY;
  if (Boolean(certificatePath) !== Boolean(privateKeyPath)) {
    throw new Error('VITE_DEV_HTTPS_CERT et VITE_DEV_HTTPS_KEY doivent être configurés ensemble.');
  }
  const https = certificatePath && privateKeyPath
    ? {
        cert: fs.readFileSync(path.resolve(certificatePath)),
        key: fs.readFileSync(path.resolve(privateKeyPath)),
      }
    : undefined;

  return {
    base: process.env.VITE_BASE_PATH || '/',
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      {
        name: 'dev-api-fallback',
        configureServer(server) {
          if (process.env.VITE_API_PROXY_TARGET) return;
          server.middlewares.use('/api', (_req, res) => {
            res.statusCode = 404;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ code: 'API_NOT_CONFIGURED', message: 'Backend API non configuré en mode aperçu.' }));
          });
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, 'src'),
      },
    },
    server: {
      host: '0.0.0.0',
      ...(https ? { https } : {}),
      allowedHosts: true as const,
      ...(process.env.VITE_API_PROXY_TARGET
        ? {
            proxy: {
              '/api': process.env.VITE_API_PROXY_TARGET,
            },
          }
        : {}),
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'vendor-react',
                test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
                priority: 30,
              },
              {
                name: 'vendor-query',
                test: /node_modules[\\/]@tanstack[\\/]/,
                priority: 25,
              },
              {
                name: 'vendor-motion',
                test: /node_modules[\\/]motion[\\/]/,
                priority: 20,
              },
              {
                name: 'vendor-ui',
                test: /node_modules[\\/](@base-ui|lucide-react|embla-carousel)[\\/]/,
                priority: 15,
              },
            ],
          },
        },
      },
    },
  };
});
