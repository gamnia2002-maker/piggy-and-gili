import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: '/piggy-and-gili/',
  plugins: [react()],
})
