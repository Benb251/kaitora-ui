import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

function rewritePublicAssetBase(base: string): Plugin {
  const normalized = base.endsWith('/') ? base : `${base}/`;
  return {
    name: 'kaitora-rewrite-public-asset-base',
    transform(code, id) {
      if (normalized === '/' || !/[\\/]src[\\/]/.test(id) || !/\.(ts|tsx|js|jsx|css)$/.test(id)) {
        return null;
      }
      const replaced = code.replace(/(["'`])\/assets\//g, `$1${normalized}assets/`);
      return replaced === code ? null : { code: replaced, map: null };
    },
  };
}

export default defineConfig(() => {
  const base = process.env.VITE_BASE_PATH || '/';
  return {
    base,
    plugins: [react(), rewritePublicAssetBase(base)],
    // Serve extracted KAITORA UI Kit directly at / (so /assets/* resolves cross-platform on Windows, macOS, and Cloud Linux)
    publicDir: '../kaitora-ui-kit',
    server: {
      port: 5173,
      fs: {
        allow: ['..'],
      },
    },
  };
});
