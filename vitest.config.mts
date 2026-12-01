import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const backendRequire = createRequire(path.resolve(rootDir, 'apps/backend/package.json'));

function resolveBackendPkg(name: string): string {
  return path.dirname(backendRequire.resolve(`${name}/package.json`));
}

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(rootDir, 'apps/backend/src'),
      '@teachme/shared': path.resolve(rootDir, 'packages/shared/src/index.ts'),
      express: resolveBackendPkg('express'),
      'cookie-parser': resolveBackendPkg('cookie-parser'),
      multer: resolveBackendPkg('multer'),
      zod: resolveBackendPkg('zod'),
      '@prisma/client': resolveBackendPkg('@prisma/client'),
    },
  },
  test: {
    environment: 'node',
    include: ['packages/tests/vitest/**/*.test.ts'],
    clearMocks: true,
    restoreMocks: true,
    testTimeout: 15_000,
  },
});
