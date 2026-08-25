import { fileURLToPath, URL } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  build: {
    emptyOutDir: true,
    lib: {
      entry: fileURLToPath(new URL('./src/index.ts', import.meta.url)),
      name: 'TableKit',
      formats: ['es', 'umd'],
      fileName: format => format === 'es' ? 'index.mjs' : 'index.js'
    },
    minify: false,
    outDir: 'dist',
    sourcemap: false,
    rolldownOptions: {
      external: ['vue', 'lodash-es'],
      output: {
        exports: 'named',
        globals: {
          'lodash-es': '_',
          'vue': 'Vue'
        }
      }
    }
  },
  oxc: {
    jsx: {
      runtime: 'classic',
      pragma: 'h',
      pragmaFrag: 'Fragment',
      development: false
    }
  },
  define: {
    '__DEV__': JSON.stringify(false),
    'process.env.NODE_ENV': JSON.stringify('production')
  }
})
