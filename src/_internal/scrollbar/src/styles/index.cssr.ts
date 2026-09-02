import { c, cB, cE, cM } from '../../../../_utils/cssr'
import { fadeInTransition } from '../../../../_utils/transitions/fade-in.cssr'

// vars:
// --i-scrollbar-bezier
// --i-scrollbar-color
// --i-scrollbar-color-hover
// --i-scrollbar-width
// --i-scrollbar-height
// --i-scrollbar-border-radius
// --i-scrollbar-rail-inset-horizontal
// --i-scrollbar-rail-inset-vertical
// --i-scrollbar-rail-color
export default cB('scrollbar', `
  overflow: hidden;
  position: relative;
  z-index: auto;
  height: 100%;
  width: 100%;
`, [
  c('>', [
    cB('scrollbar-container', `
      width: 100%;
      overflow: scroll;
      height: 100%;
      min-height: inherit;
      max-height: inherit;
      scrollbar-width: none;
    `, [
      c('&::-webkit-scrollbar, &::-webkit-scrollbar-track-piece, &::-webkit-scrollbar-thumb', `
        width: 0;
        height: 0;
        display: none;
      `),
      c('>', [
        // We can't set overflow hidden since it affects positioning.
        cB('scrollbar-content', `
          box-sizing: border-box;
          min-width: 100%;
        `)
      ])
    ])
  ]),
  c('>, +', [
    cB('scrollbar-rail', `
      position: absolute;
      pointer-events: none;
      user-select: none;
      background: var(--i-scrollbar-rail-color);
      -webkit-user-select: none;
    `, [
      cM('horizontal', `
        height: var(--i-scrollbar-height);
      `, [
        c('>', [
          cE('scrollbar', `
            height: var(--i-scrollbar-height);
            border-radius: var(--i-scrollbar-border-radius);
            right: 0;
          `)
        ])
      ]),
      cM('horizontal--top', `
        top: var(--i-scrollbar-rail-top-horizontal-top);
        right: var(--i-scrollbar-rail-right-horizontal-top);
        bottom: var(--i-scrollbar-rail-bottom-horizontal-top);
        left: var(--i-scrollbar-rail-left-horizontal-top);
      `),
      cM('horizontal--bottom', `
        top: var(--i-scrollbar-rail-top-horizontal-bottom);
        right: var(--i-scrollbar-rail-right-horizontal-bottom);
        bottom: var(--i-scrollbar-rail-bottom-horizontal-bottom);
        left: var(--i-scrollbar-rail-left-horizontal-bottom);
      `),
      cM('vertical', `
        width: var(--i-scrollbar-width);
      `, [
        c('>', [
          cE('scrollbar', `
            width: var(--i-scrollbar-width);
            border-radius: var(--i-scrollbar-border-radius);
            bottom: 0;
          `)
        ])
      ]),
      cM('vertical--left', `
        top: var(--i-scrollbar-rail-top-vertical-left);
        right: var(--i-scrollbar-rail-right-vertical-left);
        bottom: var(--i-scrollbar-rail-bottom-vertical-left);
        left: var(--i-scrollbar-rail-left-vertical-left);
      `),
      cM('vertical--right', `
        top: var(--i-scrollbar-rail-top-vertical-right);
        right: var(--i-scrollbar-rail-right-vertical-right);
        bottom: var(--i-scrollbar-rail-bottom-vertical-right);
        left: var(--i-scrollbar-rail-left-vertical-right);
      `),
      cM('disabled', [
        c('>', [
          cE('scrollbar', 'pointer-events: none;')
        ])
      ]),
      c('>', [
        cE('scrollbar', `
          z-index: 1;
          position: absolute;
          cursor: pointer;
          pointer-events: all;
          touch-action: none;
          background-color: var(--i-scrollbar-color);
          transition: background-color .2s var(--i-scrollbar-bezier);
        `, [
          fadeInTransition(),
          c('&:hover', 'background-color: var(--i-scrollbar-color-hover);')
        ])
      ])
    ])
  ])
])
