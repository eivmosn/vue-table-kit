import { spawnSync } from 'node:child_process'
import { cp, mkdir, readdir, rm } from 'node:fs/promises'
import { resolve } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

// 递归复制 es/ 目录下所有 .d.ts 到 lib/（保持相对路径），让 CJS 产物也有声明文件。
// d.ts 内容与模块格式无关（都是 import/export 语法），直接复用 es 的声明即可。
async function copyDts(srcDir, destDir) {
  const entries = await readdir(srcDir, { withFileTypes: true })
  for (const entry of entries) {
    const src = resolve(srcDir, entry.name)
    const dest = resolve(destDir, entry.name)
    if (entry.isDirectory()) {
      await mkdir(dest, { recursive: true })
      await copyDts(src, dest)
    }
    else if (entry.name.endsWith('.d.ts')) {
      await cp(src, dest)
    }
  }
}

const root = resolve(fileURLToPath(new URL('..', import.meta.url)))
const dirs = ['dist', 'dist-of', 'es', 'lib']

await Promise.all(dirs.map(dir => rm(resolve(root, dir), { force: true, recursive: true })))

function run(command, args) {
  const result = spawnSync(command, args, {
    cwd: root,
    stdio: 'inherit'
  })
  if (result.status !== 0)
    process.exit(result.status ?? 1)
}

// 1. 类型声明 -> es/（与 ESM 产物同目录，按目录结构生成 .d.ts）
run('pnpm', ['exec', 'vue-tsc', '-p', 'tsconfig.package.json'])

// 2. 未压缩 ESM -> es/*.mjs（preserveModules，供打包器消费）
run('pnpm', ['exec', 'vite', 'build', '-c', 'vite.package.config.ts', '--mode', 'es'])

// 3. 未压缩 CJS -> lib/*.js（preserveModules，供 require 消费）
run('pnpm', ['exec', 'vite', 'build', '-c', 'vite.package.config.ts', '--mode', 'lib'])

// 4. 分发产物 -> dist-of/（单 bundle，4 文件 = UMD+ESM × dev+prod）
for (const mode of ['umd-dev', 'esm-dev', 'umd-prod', 'esm-prod'])
  run('pnpm', ['exec', 'vite', 'build', '-c', 'vite.package.config.ts', '--mode', mode])

// 5. lib 目录复制 d.ts 与 CJS 产物同目录
await copyDts(resolve(root, 'es'), resolve(root, 'lib'))
