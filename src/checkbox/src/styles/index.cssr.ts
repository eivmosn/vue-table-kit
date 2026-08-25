import { c, cB, cE, cM } from '../../../_utils/cssr'
import { iconSwitchTransition } from '../../../_utils/transitions/icon-switch.cssr'

// vars:
// --i-label-line-height
// --i-bezier
// --i-size
// --i-border
// --i-border-focus
// --i-border-checked
// --i-border-disabled
// --i-border-disabled-checked
// --i-box-shadow-focus
// --i-color
// --i-color-checked
// --i-color-table
// --i-color-disabled
// --i-color-disabled-checked
// --i-text-color
// --i-text-color-disabled
// --i-check-mark-color
// --i-check-mark-color-disabled
// --i-check-mark-color-disabled-checked
// --i-border-radius
// --i-font-size
// --i-label-padding
export default c([
  cB('checkbox', `
    font-size: var(--i-font-size);
    outline: none;
    cursor: pointer;
    display: inline-flex;
    flex-wrap: nowrap;
    align-items: flex-start;
    word-break: break-word;
    line-height: var(--i-size);
    --i-merged-color-table: var(--i-color-table);
  `, [
    cM('show-label', 'line-height: var(--i-label-line-height);'),
    c('&:hover', [
      cB('checkbox-box', [
        cE('border', 'border: var(--i-border-checked);')
      ])
    ]),
    c('&:focus:not(:active)', [
      cB('checkbox-box', [
        cE('border', `
          border: var(--i-border-focus);
          box-shadow: var(--i-box-shadow-focus);
        `)
      ])
    ]),
    cM('inside-table', [
      cB('checkbox-box', `
        background-color: var(--i-merged-color-table);
      `)
    ]),
    cM('checked', [
      cB('checkbox-box', `
        background-color: var(--i-color-checked);
      `, [
        cB('checkbox-icon', [
          // if not set width to 100%, safari & old chrome won't display the icon
          c('.check-icon', `
            opacity: 1;
            transform: scale(1);
          `)
        ])
      ])
    ]),
    cM('indeterminate', [
      cB('checkbox-box', [
        cB('checkbox-icon', [
          c('.check-icon', `
            opacity: 0;
            transform: scale(.5);
          `),
          c('.line-icon', `
            opacity: 1;
            transform: scale(1);
          `)
        ])
      ])
    ]),
    cM('checked, indeterminate', [
      c('&:focus:not(:active)', [
        cB('checkbox-box', [
          cE('border', `
            border: var(--i-border-checked);
            box-shadow: var(--i-box-shadow-focus);
          `)
        ])
      ]),
      cB('checkbox-box', `
        background-color: var(--i-color-checked);
        border-left: 0;
        border-top: 0;
      `, [
        cE('border', {
          border: 'var(--i-border-checked)'
        })
      ])
    ]),
    cM('disabled', {
      cursor: 'not-allowed'
    }, [
      cM('checked', [
        cB('checkbox-box', `
          background-color: var(--i-color-disabled-checked);
        `, [
          cE('border', {
            border: 'var(--i-border-disabled-checked)'
          }),
          cB('checkbox-icon', [
            c('.check-icon, .line-icon', {
              fill: 'var(--i-check-mark-color-disabled-checked)'
            })
          ])
        ])
      ]),
      cB('checkbox-box', `
        background-color: var(--i-color-disabled);
      `, [
        cE('border', `
          border: var(--i-border-disabled);
        `),
        cB('checkbox-icon', [
          c('.check-icon, .line-icon', `
            fill: var(--i-check-mark-color-disabled);
          `)
        ])
      ]),
      cE('label', `
        color: var(--i-text-color-disabled);
      `)
    ]),
    cB('checkbox-box-wrapper', `
      position: relative;
      width: var(--i-size);
      flex-shrink: 0;
      flex-grow: 0;
      user-select: none;
      -webkit-user-select: none;
    `),
    cB('checkbox-box', `
      position: absolute;
      left: 0;
      top: 50%;
      transform: translateY(-50%);
      height: var(--i-size);
      width: var(--i-size);
      display: inline-block;
      box-sizing: border-box;
      border-radius: var(--i-border-radius);
      background-color: var(--i-color);
      transition: background-color 0.3s var(--i-bezier);
    `, [
      cE('border', `
        transition:
          border-color .3s var(--i-bezier),
          box-shadow .3s var(--i-bezier);
        border-radius: inherit;
        position: absolute;
        left: 0;
        right: 0;
        top: 0;
        bottom: 0;
        border: var(--i-border);
      `),
      cB('checkbox-icon', `
        display: flex;
        align-items: center;
        justify-content: center;
        position: absolute;
        left: 1px;
        right: 1px;
        top: 1px;
        bottom: 1px;
      `, [
        c('.check-icon, .line-icon', `
          width: 100%;
          fill: var(--i-check-mark-color);
          opacity: 0;
          transform: scale(0.5);
          transform-origin: center;
          transition:
            fill 0.3s var(--i-bezier),
            transform 0.3s var(--i-bezier),
            opacity 0.3s var(--i-bezier),
            border-color 0.3s var(--i-bezier);
        `),
        iconSwitchTransition({
          left: '1px',
          top: '1px'
        })
      ])
    ]),
    cE('label', `
      color: var(--i-text-color);
      transition: color .3s var(--i-bezier);
      user-select: none;
      -webkit-user-select: none;
      padding: var(--i-label-padding);
      font-weight: var(--i-label-font-weight);
    `, [
      c('&:empty', {
        display: 'none'
      })
    ])
  ]),
])
