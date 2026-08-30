import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: '/ROTAGAL/',
  // Firestore se descarga sólo al usar el catálogo remoto o /carga. Su bundle
  // asíncrono supera el umbral predeterminado, pero no bloquea la carga inicial.
  build: { chunkSizeWarningLimit: 750 },
})
