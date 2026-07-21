import { defineConfig } from 'vite'

export default defineConfig({
  server: {
    host: 'localhost',
    port: 4173,
  },
  build: {
    target: 'es2022',
  },
})
