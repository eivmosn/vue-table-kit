import { fileURLToPath, URL } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// --mode es : 输出未压缩 ESM 到 es/（发布给打包器消费，保留可读性）
// --mode umd: 输出压缩 UMD 到 dist/（unpkg/jsdelivr 直接引用）
export default defineConfig(({ mode }) => ({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  build: {
    // 清理由 build-package.mjs 统一完成，避免 vite 清掉 vue-tsc 生成的声明文件
    emptyOutDir: false,
    lib: {
      entry: fileURLToPath(new URL('./src/index.ts', import.meta.url)),
      name: 'TableKit',
      formats: mode === 'es' ? ['es'] : ['umd'],
      fileName: format => format === 'es' ? 'index.mjs' : 'index.js'
    },
    minify: 'oxc',
    outDir: mode === 'es' ? 'es' : 'dist',
    // ESM 压缩后保留 sourcemap，消费方调试时仍可回溯源码
    sourcemap: mode === 'es',
    rolldownOptions: {
      external: ['vue'],
      output: {
        exports: 'named',
        globals: {
          vue: 'Vue'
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
}))
