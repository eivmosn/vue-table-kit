import { c, cB, cE, cM, cNotM } from '../../../_utils/cssr'

// vars:
// --i-bezier
// --i-box-shadow
// --i-box-shadow-active
// --i-box-shadow-disabled
// --i-box-shadow-focus
// --i-box-shadow-hover
// --i-color
// --i-color-disabled
// --i-dot-color-active
// --i-dot-color-disabled
// --i-radio-size
// --i-color-active
export default cB('radio', `
  line-height: 16px;
  outline: none;
  position: relative;
  user-select: none;
  -webkit-user-select: none;
  display: inline-flex;
  align-items: flex-start;
  flex-wrap: nowrap;
  word-break: break-word;
`, [
  cM('checked', [
    cE('dot', `
      background-color: var(--i-color-active);
    `)
  ]),
  cE('dot-wrapper', `
    position: relative;
    flex-shrink: 0;
    flex-grow: 0;
    width: var(--i-radio-size);
    height: var(--i-radio-size);
  `),
  cB('radio-input', `
    position: absolute;
    border: 0;
    width: 0;
    height: 0;
    opacity: 0;
    margin: 0;
  `),
  cE('dot', `
    position: absolute;
    top: 50%;
    left: 0;
    transform: translateY(-50%);
    height: var(--i-radio-size);
    width: var(--i-radio-size);
    background: var(--i-color);
    box-shadow: var(--i-box-shadow);
    border-radius: 50%;
    transition:
      background-color .3s var(--i-bezier),
      box-shadow .3s var(--i-bezier);
  `, [
    c('&::before', `
      content: "";
      opacity: 0;
      position: absolute;
      left: 4px;
      top: 4px;
      height: calc(100% - 8px);
      width: calc(100% - 8px);
      border-radius: 50%;
      transform: scale(.8);
      background: var(--i-dot-color-active);
      transition:
        opacity .3s var(--i-bezier),
        background-color .3s var(--i-bezier),
        transform .3s var(--i-bezier);
    `),
    cM('checked', {
      boxShadow: 'var(--i-box-shadow-active)'
    }, [
      c('&::before', `
        opacity: 1;
        transform: scale(1);
      `)
    ])
  ]),
  cNotM('disabled', `
    cursor: pointer;
  `, [
    c('&:hover', [
      cE('dot', {
        boxShadow: 'var(--i-box-shadow-hover)'
      })
    ]),
    cM('focus', [
      c('&:not(:active)', [
        cE('dot', {
          boxShadow: 'var(--i-box-shadow-focus)'
        })
      ])
    ])
  ]),
  cM('disabled', `
    cursor: not-allowed;
  `, [
    cE('dot', {
      boxShadow: 'var(--i-box-shadow-disabled)',
      backgroundColor: 'var(--i-color-disabled)'
    }, [
      c('&::before', {
        backgroundColor: 'var(--i-dot-color-disabled)'
      }),
      cM('checked', `
        opacity: 1;
      `)
    ]),
    cB('radio-input', `
      cursor: not-allowed;
    `)
  ])
])
