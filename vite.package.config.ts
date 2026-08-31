import { fileURLToPath, URL } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// 库产物配置，两种产物形态：
//
// A. 源码级产物（打包器消费，多模块保留目录结构）：
//    --mode es  -> es/*.mjs   未压缩 ESM，preserveModules，external 全部依赖
//    --mode lib -> lib/*.js   未压缩 CJS，preserveModules，external 全部依赖
//
// B. 浏览器/分发产物（dist-of/，单 bundle，4 文件 = UMD+ESM × dev+prod）：
//    --mode umd-dev   -> dist-of/index.js        UMD 开发版（含警告，未压缩）
//    --mode esm-dev   -> dist-of/index.mjs       ESM 开发版（含警告，未压缩）
//    --mode umd-prod  -> dist-of/index.prod.js   UMD 生产版（压缩，移除警告）
//    --mode esm-prod  -> dist-of/index.prod.mjs  ESM 生产版（压缩，移除警告）
//
// dist-of 参考 naive-ui 标准：dev 版保留 __DEV__ 警告代码，prod 版 tree-shake 掉
// 警告并压缩；vue 作为 peer 依赖始终 external（UMD 映射到全局 Vue，ESM 保持 bare import），
// 其余 runtime 依赖（css-render/evtd/seemly 等）bundle 进单文件，browser 直接引用无需安装。
//
// 公共 API 只有顶层 DataTable（src/index.ts -> src/data-table）。
// checkbox / radio / ellipsis / empty 是内部实现组件，不对外导出。
// demo 文件（demo/*）不在任何入口的依赖图中，天然不会进入产物。

// 源码级产物需要外部化的运行时依赖（vue 是 peer，其余是 dependencies，均由使用方安装）
const EXTERNALS = [
  '@css-render/plugin-bem',
  '@css-render/vue3-ssr',
  'css-render',
  'evtd',
  'seemly',
  'vooks'
]

const LIB_ENTRY = fileURLToPath(new URL('./src/index.ts', import.meta.url))

export default defineConfig(({ mode }) => {
  // A. 源码级产物
  const isCjs = mode === 'lib'
  const isSourceLevel = mode === 'es' || isCjs

  // B. dist-of 分发产物
  const isDistOf = mode === 'umd-dev' || mode === 'esm-dev' || mode === 'umd-prod' || mode === 'esm-prod'
  const isUmd = mode === 'umd-dev' || mode === 'umd-prod'
  const isProd = mode === 'umd-prod' || mode === 'esm-prod'

  let format
  let outDir
  let fileName
  let preserveModules
  let minify

  if (isSourceLevel) {
    format = isCjs ? 'cjs' : 'es'
    outDir = isCjs ? 'lib' : 'es'
    preserveModules = true
    minify = false
  }
  else {
    // dist-of
    format = isUmd ? 'umd' : 'es'
    outDir = 'dist'
    fileName = isProd ? `index.prod.${isUmd ? 'js' : 'mjs'}` : `index.${isUmd ? 'js' : 'mjs'}`
    preserveModules = false
    minify = isProd ? 'oxc' : false
  }

  return {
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
        entry: LIB_ENTRY,
        name: 'TableKit',
        formats: [format],
        ...(isDistOf ? { fileName: () => fileName } : {})
      },
      minify,
      outDir,
      sourcemap: false,
      cssCodeSplit: true,
      rolldownOptions: {
        // external 策略：
        // - dist-of：只 external vue（映射到全局 Vue），其余 runtime 依赖 bundle 进单文件。
        // - es/lib：external vue + 所有 dependencies，由使用方安装，避免打进源码级产物。
        external: (id) => {
          if (id === 'vue')
            return true
          if (isDistOf)
            return false
          return EXTERNALS.some(name => id === name || id.startsWith(`${name}/`))
        },
        output: {
          exports: 'named',
          preserveModules,
          preserveModulesRoot: fileURLToPath(new URL('./src', import.meta.url)),
          entryFileNames: isDistOf ? fileName : `[name].${format === 'es' ? 'mjs' : 'js'}`,
          chunkFileNames: isDistOf ? undefined : `[name].${format === 'es' ? 'mjs' : 'js'}`,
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
        development: !isProd
      }
    },
    define: {
      '__DEV__': JSON.stringify(!isProd),
      'process.env.NODE_ENV': JSON.stringify(isProd ? 'production' : 'development')
    }
  }
})
