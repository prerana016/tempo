import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  // relative paths so the build works on GitHub Pages (served from /tempo/) or any static host
  base: './',
  plugins: [react()],
})
