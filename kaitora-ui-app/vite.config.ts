import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Serve extracted KAITORA UI Kit directly at / (so /assets/* resolves cross-platform on Windows, macOS, and Cloud Linux)
  publicDir: '../kaitora-ui-kit',
  server: {
    port: 5173,
    fs: {
      allow: ['..'],
    },
  },
});
