import type { CNode } from 'css-render'
import { useSsrAdapter } from '@css-render/vue3-ssr'
import { onBeforeMount } from 'vue'
import { cssrAnchorMetaName, namespace } from '../_utils/cssr'

export default function useStyle(
  mountId: string,
  style: CNode
): void {
  const ssrAdapter = useSsrAdapter()
  const mountStyle = (): void => {
    style.mount({
      id: namespace + mountId,
      head: true,
      anchorMetaName: cssrAnchorMetaName,
      props: {
        bPrefix: `.${namespace}-`
      },
      ssr: ssrAdapter,
    })
  }
  if (ssrAdapter) {
    mountStyle()
  }
  else {
    onBeforeMount(mountStyle)
  }
}
