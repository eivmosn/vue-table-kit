# vue-table-kit

基于 Vue 3 的高性能数据表格组件库。

## 使用

```ts
import { DataTable } from 'vue-table-kit'
```

## data-table 目录结构

```
data-table/
├── index.ts                        # 包级入口：对外公共 API（唯一出口）
└── src/
    ├── index.tsx                   # 根组件 DataTable（状态编排 + provide 注入上下文）
    ├── interface.ts                # 类型聚合 barrel（所有对外/对内类型出口）
    ├── addons/                     # 行数据插件（筛选 / 排序）
    ├── cell-types/                 # 内置单元格类型的渲染实现（tag…）
    ├── composables/                # 状态逻辑（use-*，kebab-case）
    ├── layouts/                    # 纯布局算法（固定列解析、单元格合并）
    ├── row-drag/                   # 行拖拽（排序、视觉、自动滚动）
    ├── styles/                     # css-render 样式片段（layout / cell / table…）
    ├── table-parts/
    │   ├── index.tsx               # 目录组装入口（MainTable：表头/表身/汇总编排）
    │   ├── TableBody.tsx           # 表身（组件，PascalCase）
    │   ├── body/                   # 表身纯渲染函数（kebab-case）
    │   └── header/                 # 表头列宽拖拽控制器、ResizeButton
    ├── types/                      # 类型定义（按领域拆分）
    ├── utils/                      # 纯工具（column / style / value + barrel）
    └── virtualization/             # 虚拟滚动
        ├── core/                   # 纯算法（变高行索引、列窗口）
        └── vue/                    # Vue 组件与 composables
```

## 命名约定

- **kebab-case 是默认**：模块文件一律小写连字符（`use-body-data.ts`、`body-render-cell.tsx`）
- **PascalCase 仅限组件**：默认导出 Vue 组件且文件名即组件名（`TableBody.tsx`、`VirtualList.tsx`）
- **`index.tsx` 语义**：目录的组装入口（如 `table-parts/index.tsx` 即 MainTable）；`index.ts` 用于 barrel 或包级入口
- **纯渲染函数**：`renderXxx(options)` 形式，用显式参数传递依赖，不创建组件实例

## 三层入口分工

| 文件 | 职责 |
|---|---|
| `data-table/index.ts` | 包级公共 API，外部唯一入口 |
| `data-table/src/index.tsx` | 根组件（default export DataTable） |
| `data-table/src/interface.ts` | 类型聚合 barrel |

## 开发

```bash
pnpm run dev        # 启动 demo
pnpm run typecheck  # vue-tsc 类型检查
pnpm run lint       # ESLint
pnpm run test       # Vitest
pnpm run build      # 类型检查 + 构建
```
