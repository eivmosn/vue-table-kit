import { spawnSync } from 'node:child_process'
import { cp, mkdir, rm, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const root = resolve(fileURLToPath(new URL('..', import.meta.url)))
const dirs = ['dist', 'es', 'lib']

await Promise.all(dirs.map(dir => rm(resolve(root, dir), { force: true, recursive: true })))

function run(command, args) {
  const result = spawnSync(command, args, {
    cwd: root,
    stdio: 'inherit'
  })
  if (result.status !== 0)
    process.exit(result.status ?? 1)
}

// 1. 类型声明 → es/（与 ESM 产物同目录）
run('pnpm', ['exec', 'vue-tsc', '-p', 'tsconfig.package.json'])
// 2. 未压缩 ESM → es/index.mjs（供打包器消费，保留可读性）
run('pnpm', ['exec', 'vite', 'build', '-c', 'vite.package.config.ts', '--mode', 'es'])
// 3. 压缩 UMD → dist/index.js（unpkg/jsdelivr 直接引用）
run('pnpm', ['exec', 'vite', 'build', '-c', 'vite.package.config.ts', '--mode', 'umd'])

// 4. CommonJS 入口复用 UMD 产物（UMD 包裹层自带 CJS 分支）
await mkdir(resolve(root, 'lib'), { recursive: true })
await cp(resolve(root, 'dist/index.js'), resolve(root, 'lib/index.js'))
await writeFile(resolve(root, 'lib/package.json'), '{"type":"commonjs"}\n')
