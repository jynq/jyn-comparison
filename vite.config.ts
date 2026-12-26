import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { pl } from './src/i18n/locales/pl.ts'

export default defineConfig({
  base: './',
  plugins: [
    react(),
    {
      name: 'page-description',
      transformIndexHtml: (html) =>
        html.replace('%TITLE%', pl.meta.title).replace('%DESCRIPTION%', pl.meta.description),
    },
  ],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: { modules: { classNameStrategy: 'non-scoped' } },
  },
})
