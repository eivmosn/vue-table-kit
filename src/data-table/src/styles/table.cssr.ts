import type { CNode } from 'css-render'
import { c, cB, cM, cNotM } from '../../../_utils/cssr'

/**
 * 表格级修饰与基础表格样式：空态、加载态、单列/单线、边框、
 * 过渡开关、底部边框及 base-table 各区域。
 * 模板字符串内的缩进与拆分前保持完全一致，保证渲染出的 CSS 逐字节不变。
 */
export const dataTableTableStyles: CNode[] = [
  cB('data-table-empty', `
      box-sizing: border-box;
      padding: var(--i-empty-padding);
      flex-grow: 1;
      flex-shrink: 0;
      opacity: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: opacity .3s var(--i-bezier);
    `, [
    cM('hide', `
        opacity: 0;
      `)
  ]),
  cB('data-table-wrapper', `
      position: relative;
      opacity: 1;
      transition: opacity .3s var(--i-bezier), border-color .3s var(--i-bezier);
      border-top-left-radius: var(--i-border-radius);
      border-top-right-radius: var(--i-border-radius);
      line-height: var(--i-line-height);
    `),
  cM('loading', [
    cB('data-table-wrapper', `
        opacity: var(--i-opacity-loading);
        pointer-events: none;
      `, [
      c('&::after', `
      content: "";
      position: absolute;
      inset: 0;
      z-index: 3;
      background-color: rgba(220,220,220,0.4);
    `)
    ])
  ]),
  cM('single-column', [
    cB('data-table-td', `
        box-shadow: none;
      `, [
      c('&::after, &::before', `
          bottom: 0 !important;
        `)
    ])
  ]),
  // `showLine` is a column divider extension; singleLine disables it too.
  cM('single-line', [
    cB('data-table-td', [
      cM('show-line', [c('&::before', 'display: none;')]),
      cM('show-line-left', [c('&::after', 'display: none;')])
    ])
  ]),
  cNotM('single-line', [
    cB('data-table-th', `
        border-right: 1px solid var(--i-merged-border-color);
      `, [
      cM('fixed-right', [
        c('&::before', `
            content: '';
            position: absolute;
            top: 0;
            bottom: 0;
            left: -1px;
            width: 1px;
            background-color: var(--i-merged-border-color);
            pointer-events: none;
          `)
      ]),
      cM('last', `
          border-right: 0 solid var(--i-merged-border-color);
        `)
    ]),
    cB('data-table-td', `
        border-right: 1px solid var(--i-merged-border-color);
      `, [
      cM('fixed-right', [
        c('&::before', `
            content: '';
            position: absolute;
            top: 0;
            bottom: 0;
            left: -1px;
            width: 1px;
            background-color: var(--i-merged-border-color);
            pointer-events: none;
          `)
      ]),
      cM('last-col', `
          border-right: 0 solid var(--i-merged-border-color);
        `)
    ])
  ]),
  cM('bordered', [
    cB('data-table-wrapper', `
        border: 1px solid var(--i-merged-border-color);
        border-bottom-left-radius: var(--i-border-radius);
        border-bottom-right-radius: var(--i-border-radius);
        overflow: hidden;
      `)
  ]),
  // 无外框时表头与汇总区的横向分隔边框一并去掉，margin 补偿同步重置
  cNotM('bordered', [
    cB('data-table-th', `
        border-bottom: 0;
      `),
    cB('data-table-base-table-summary', `
        margin-top: 0;
        border-top: 0;
      `, [
      cM('top', `
          margin-bottom: 0;
          border-bottom: 0;
        `)
    ])
  ]),
  cB('data-table-base-table', [
    cM('transition-disabled', [
      cB('data-table-th', [c('&::after, &::before', 'transition: none;')]),
      cB('data-table-td', [c('&::after, &::before', 'transition: none;')])
    ])
  ]),
  cM('bottom-bordered', [
    cB('data-table-td', [
      cM('last-row', `
          box-shadow: inset 0 -1px var(--i-merged-border-color);
        `)
    ])
  ]),
  cB('data-table-table', `
      font-variant-numeric: tabular-nums;
      width: 100%;
      word-break: break-word;
      transition: background-color .3s var(--i-bezier);
      border-collapse: separate;
      border-spacing: 0;
      background-color: var(--i-merged-td-color);
    `),
  // 数据区空白（minHeight 撑出的 scrollbar 容器区域）背景与单元格一致，
  // 避免 dark 模式下透出白色
  cB('data-table-base-table-body', `
      background-color: var(--i-merged-td-color);
    `),
  cB('data-table-base-table-header', `
      border-top-left-radius: calc(var(--i-border-radius) - 1px);
      border-top-right-radius: calc(var(--i-border-radius) - 1px);
      z-index: 3;
      overflow: scroll;
      flex-shrink: 0;
      transition: border-color .3s var(--i-bezier);
      scrollbar-width: none;
    `, [
    c('&::-webkit-scrollbar, &::-webkit-scrollbar-track-piece, &::-webkit-scrollbar-thumb', `
        display: none;
        width: 0;
        height: 0;
      `)
  ]),
  cB('data-table-base-table-summary', `
      position: relative;
      z-index: 2;
      overflow: hidden;
      flex-shrink: 0;
      margin-top: -1px;
      border-top: 1px solid var(--i-merged-border-color);
      background-color: var(--i-merged-th-color);
      scrollbar-width: none;
    `, [
    cM('top', `
        margin-top: 0;
        margin-bottom: -1px;
        border-top: 0;
        border-bottom: 1px solid var(--i-merged-border-color);
      `),
    cB('data-table-td', [
      cM('last-row', `
          box-shadow: none;
        `)
    ]),
    c('&::-webkit-scrollbar, &::-webkit-scrollbar-track-piece, &::-webkit-scrollbar-thumb', `
        display: none;
        width: 0;
        height: 0;
      `)
  ])
]
