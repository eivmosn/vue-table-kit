import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  define: {
    __DEV__: JSON.stringify(true)
  },
  test: {
    // vueuc-main 是从上游拷贝的源码，拥有独立的 vitest 配置与 browser 测试环境，
    // 不属于本表格项目的测试范围，不在此运行。
    exclude: [
      '**/node_modules/**',
      '**/dist/**'
    ]
  }
})
