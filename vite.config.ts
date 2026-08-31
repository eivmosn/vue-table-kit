import { fileURLToPath, URL } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
  // demo 站点：root 指向 demo/，index.html 与入口都在这里
  root: 'demo',
  plugins: [vue()],
  resolve: {
    alias: {
      // @ 仍指向库源码目录，demo 内可用 @/ 引用
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  build: {
    // demo 站点与包产物分离：dist/ 仅用于发布包（UMD），demo 输出到 site/
    outDir: 'site'
  },
  define: {
    // eslint-disable-next-line node/prefer-global/process
    __DEV__: JSON.stringify(process.env.NODE_ENV !== 'production')
  },
  oxc: {
    jsx: {
      runtime: 'classic',
      pragma: 'h',
      pragmaFrag: 'Fragment',
      development: false
    }
  }
})
