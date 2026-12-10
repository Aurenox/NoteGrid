import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  preview: {
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
});
