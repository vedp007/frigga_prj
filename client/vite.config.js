import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Forward API calls to Express in development, so the browser sees one origin.
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
});
