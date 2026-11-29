import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'NUTRIVIDA_')
  // El destino AWS existente puede seleccionarse con NUTRIVIDA_BACKEND=http://172.31.43.186:8081.
  const backend = process.env.NUTRIVIDA_BACKEND || env.NUTRIVIDA_BACKEND || 'http://localhost:8081'
  return {
  server: {
    proxy: {
      '/api': backend,
      '/swagger-ui': backend,
      '/v3/api-docs': backend,
    },
  },
  plugins: [react()],
  test: {
    environment: 'jsdom', // Simula el DOM para dibujar e interactuar con React.
    include: ['src/**/*.test.{js,jsx}'],
    setupFiles: ['./src/setupTests.js'],
    testTimeout: 15000, // Margen para escribir en formularios al medir cobertura.
    coverage: {
      provider: 'v8',
      // Incluye también archivos sin pruebas: el porcentaje representa todo src.
      include: ['src/**/*.{js,jsx}'],
      exclude: ['src/**/*.test.{js,jsx}', 'src/setupTests.js'],
      reporter: ['text', 'html', 'json-summary', 'lcov'],
      reportsDirectory: './coverage',
    },
  },
  }
})
