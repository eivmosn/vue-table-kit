import type { PropType, SlotsType } from 'vue'
import type { ExtractPublicPropTypes } from '../../_utils'
import { computed, defineComponent, h, mergeProps, ref } from 'vue'
import { useStyle } from '../../_mixins'
import { namespace } from '../../_utils/cssr'
import style from './styles/index.cssr'

export function createLineClampClass(clsPrefix: string): string {
  return `${clsPrefix}-ellipsis--line-clamp`
}

export function createCursorClass(clsPrefix: string, cursor: string): string {
  return `${clsPrefix}-ellipsis--cursor-${cursor}`
}

export const ellipsisProps = {
  expandTrigger: String as PropType<'click'>,
  lineClamp: [Number, String] as PropType<string | number>,
  tooltip: {
    type: [Boolean, Object] as PropType<boolean | Record<string, unknown>>,
    default: true
  }
} as const

export type EllipsisProps = ExtractPublicPropTypes<typeof ellipsisProps>

export interface EllipsisSlots {
  default?: () => any[]
  tooltip?: () => any[]
}

function getText(nodes: any[] | undefined): string {
  if (!nodes)
    return ''
  return nodes.map((node) => {
    if (typeof node.children === 'string' || typeof node.children === 'number')
      return String(node.children)
    if (Array.isArray(node.children))
      return getText(node.children as any[])
    return ''
  }).join('')
}

export default defineComponent({
  name: 'Ellipsis',
  inheritAttrs: false,
  props: ellipsisProps,
  slots: Object as SlotsType<EllipsisSlots>,
  setup(props, { attrs, slots }) {
    const clsPrefix = namespace
    useStyle('-ellipsis', style)
    const expandedRef = ref(false)
    const ellipsisStyleRef = computed(() => {
      if (props.lineClamp !== undefined) {
        return {
          textOverflow: '',
          '-webkit-line-clamp': expandedRef.value ? '' : props.lineClamp
        }
      }
      return {
        textOverflow: expandedRef.value ? '' : 'ellipsis',
        '-webkit-line-clamp': ''
      }
    })
    const titleRef = computed(() => {
      if (!props.tooltip || expandedRef.value)
        return undefined
      return getText(slots.default?.()) || undefined
    })
    function handleClick(): void {
      if (props.expandTrigger === 'click')
        expandedRef.value = !expandedRef.value
    }
    function renderTrigger(): JSX.Element {
      const children = slots.default?.()
      return (
        <span
          {...mergeProps(attrs, {
            class: [
              `${clsPrefix}-ellipsis`,
              props.lineClamp !== undefined
              && createLineClampClass(clsPrefix),
              props.expandTrigger === 'click'
              && createCursorClass(clsPrefix, 'pointer')
            ],
            style: ellipsisStyleRef.value,
            title: titleRef.value,
            onClick: props.expandTrigger === 'click' ? handleClick : undefined
          })}
        >
          {props.lineClamp ? children : <span>{children}</span>}
        </span>
      )
    }
    return { renderTrigger }
  },
  render() {
    return this.renderTrigger()
  }
})
