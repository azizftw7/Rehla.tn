import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.js'],
    // Remplir un formulaire entier avec userEvent prend plusieurs secondes sous jsdom quand
    // les fichiers tournent en parallèle : 5 s (valeur par défaut) ne suffit pas toujours.
    testTimeout: 15000,
  },
})
