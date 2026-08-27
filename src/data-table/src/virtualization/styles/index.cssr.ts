import { c, namespace } from '../../../../_utils/cssr'

const cls = `.${namespace}-virtual-list`

/**
 * 虚拟列表容器样式：隐藏原生滚动条，配合内部自绘滚动条使用。
 */
export default c(`${cls}`, {
  maxHeight: 'inherit',
  height: '100%',
  overflow: 'auto',
  minWidth: '1px'
}, [
  c('&:not(.--show-scrollbar)', {
    scrollbarWidth: 'none'
  }, [
    c('&::-webkit-scrollbar, &::-webkit-scrollbar-track-piece, &::-webkit-scrollbar-thumb', {
      width: 0,
      height: 0,
      display: 'none'
    })
  ])
])
