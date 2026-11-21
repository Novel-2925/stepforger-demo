import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  // During `npm run dev`, forward API calls to the StepForger server (npm run server).
  server: { proxy: { '/api': 'http://localhost:3001' } },
})
