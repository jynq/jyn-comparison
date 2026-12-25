import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  plugins: [react()],
  build: { assetsInlineLimit: 100_000_000, cssCodeSplit: false, modulePreload: false },
})
