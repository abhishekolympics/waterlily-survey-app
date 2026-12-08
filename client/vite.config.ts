import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // The client imports the server's validation rules.
    fs: { allow: ['.', '../server/src/shared/validation.ts'] },
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
})
