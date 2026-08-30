/** 判断元素或其祖先是否被 v-show 隐藏（display: none）。 */
export function isHideByVShow(el: HTMLElement): boolean {
  let cursor: HTMLElement | null = el
  while (cursor !== null) {
    if (cursor.style.display === 'none')
      return true
    cursor = cursor.parentElement
  }
  return false
}
