import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react-swc'
import { earlyStyles } from './tools/vite/earlyStyles'
import { lightEngine, playFiles } from './tools/vite/playFiles'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), playFiles(), lightEngine(), earlyStyles()],
  test: {
    environment: 'jsdom',
  },
})
