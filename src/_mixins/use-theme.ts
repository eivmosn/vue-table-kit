import type { CNode } from 'css-render'
import type { ComputedRef, Ref } from 'vue'
import { useSsrAdapter } from '@css-render/vue3-ssr'
import { computed, onBeforeMount } from 'vue'
import { cssrAnchorMetaName, namespace } from '../_utils/cssr'

export interface Theme<T = Record<string, unknown>, R = Record<string, unknown>> {
  peers?: R
  self?: () => T
}

function getModeOverrides<T>(
  overrides: { light?: Partial<T>, dark?: Partial<T> } | undefined,
  dark: boolean
): Partial<T> {
  return (overrides?.[dark ? 'dark' : 'light'] || {}) as Partial<T>
}

type UseThemeProps<TTheme, TVars> = Readonly<{
  theme?: TTheme
  themeOverrides?: { light?: Partial<TVars>, dark?: Partial<TVars> }
  dark?: boolean
}>

export type MergedTheme<T>
  = T extends Theme<infer V, infer W>
    ? {
        self: V
        peers: W
      }
    : T

function useTheme<T, R>(
  mountId: string,
  style: CNode | undefined,
  defaultTheme: Theme<T, R> | Ref<Theme<T, R>>,
  props: UseThemeProps<Theme<T, R>, T>
): ComputedRef<MergedTheme<Theme<T, R>>> {
  const ssrAdapter = useSsrAdapter()
  if (style) {
    const mountStyle = (): void => {
      style.mount({
        id: namespace + mountId,
        head: true,
        props: {
          bPrefix: `.${namespace}-`
        },
        anchorMetaName: cssrAnchorMetaName,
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
  const mergedThemeRef = computed(() => {
    const activeTheme = props.theme
      || ('value' in defaultTheme ? defaultTheme.value : defaultTheme)
    const { self } = activeTheme
    const peers = activeTheme.peers ?? ({} as R)
    const modeOverrides = getModeOverrides(props.themeOverrides, props.dark ?? false)
    return {
      self: {
        ...self?.(),
        ...modeOverrides
      } as T,
      peers
    }
  })
  return mergedThemeRef
}

export default useTheme
