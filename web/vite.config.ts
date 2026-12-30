import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// BASE=/last-intern-standing/ for the GitHub Pages copy, STATIC=1 turns the real floor into a recording.
export default defineConfig({
  base: process.env.BASE ?? '/',
  plugins: [react()],
  define: {
    __STATIC__: JSON.stringify(process.env.STATIC === '1'),
    __ART__: JSON.stringify(process.env.ART ?? 'flat'),
  },
  server: { port: 5173, strictPort: true, proxy: { '/api': 'http://localhost:8797' } },
});
