import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react-swc'
import tailwindcss from '@tailwindcss/vite'
export default defineConfig({plugins:[react(),tailwindcss()],test:{environment:'node',setupFiles:['./src/test/setup.ts'],clearMocks:true}})