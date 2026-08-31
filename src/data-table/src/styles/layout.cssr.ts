import type { CNode } from 'css-render'
import { c, cB, cM } from '../../../_utils/cssr'
import { fadeInScaleUpTransition } from '../../../_utils/transitions/fade-in-scale-up.cssr'

/**
 * 根级布局样式：包装容器、空态、flex 高度与加载遮罩。
 * 模板字符串内的缩进与拆分前保持完全一致，保证渲染出的 CSS 逐字节不变。
 */
export const dataTableLayoutStyles: CNode[] = [
  cB('data-table-wrapper', `
      flex-grow: 1;
      display: flex;
      flex-direction: column;
    `),
  cM('empty', [
    cB('data-table-base-table', `
        height: 100%;
        display: flex;
        flex-direction: column;
      `),
    cB('data-table-base-table-body', [
      `height: 100%;`,
      cB('scrollbar-content', `
          height: 100%;
          display: flex;
          flex-direction: column;
        `)
    ])
  ]),
  cM('flex-height', [
    // 根元素撑满父容器，内部 wrapper/base-table/body 的 flex-grow 才有
    // 可分配空间；否则根高度由内容决定，自适应高度不会生效。
    c('&', `
        height: 100%;
      `),
    c('>', [
      cB('data-table-wrapper', `
          min-height: 0;
          overflow: hidden;
        `, [
        c('>', [
          cB('data-table-base-table', `
              display: flex;
              flex-direction: column;
              flex-grow: 1;
              min-height: 0;
              overflow: hidden;
            `, [
            c('>', [
              cB('data-table-base-table-body', `
                  min-height: 0;
                  flex-basis: 0;
                `, [
                // last-child means there is no empty icon
                // body is a scrollbar, we need to override height 100%
                c('&:last-child', 'flex-grow: 1;')
              ])
            ])
          ])
        ])
      ])
    ])
  ]),
  c('>', [
    cB('data-table-loading-wrapper', `
        color: var(--i-loading-color);
        font-size: var(--i-loading-size);
        position: absolute;
        left: 50%;
        top: 50%;
        transform: translateX(-50%) translateY(-50%);
        transition: color .3s var(--i-bezier);
        display: flex;
        align-items: center;
        justify-content: center;
      `, [
      fadeInScaleUpTransition({
        originalTransform: 'translateX(-50%) translateY(-50%)'
      })
    ])
  ])
]
