import type { Ref } from 'vue'
import type { TreeMate } from '../../../tree/src'
import type {
  DataTableSetupProps,
  Expandable,
  InternalRowData,
  RowKey
} from '../interface'
import { useMergedState } from 'vooks'
import { computed, ref, toRef } from 'vue'
import { call, warn } from '../../../_utils'

export function useExpand(
  props: DataTableSetupProps,
  treeMateRef: Ref<TreeMate<InternalRowData, InternalRowData, InternalRowData>>
) {
  const renderExpandRef = computed(() => {
    for (const col of props.columns) {
      if (col.type === 'expand') {
        if (__DEV__ && !col.renderExpand) {
          warn(
            'data-table',
            'column with type `expand` has no `renderExpand` prop.'
          )
        }
        return col.renderExpand
      }
    }
  })
  const expandableRef = computed(() => {
    // It's not reactive
    let expandable: Expandable<any> | undefined
    for (const col of props.columns) {
      if (col.type === 'expand') {
        expandable = col.expandable
        break
      }
    }
    return expandable
  })

  const uncontrolledExpandedRowKeysRef = ref(
    props.defaultExpandAll
      ? renderExpandRef?.value
        ? (() => {
            const expandedKeys: RowKey[] = []
            treeMateRef.value.treeNodes.forEach((tmNode) => {
              if (expandableRef.value?.(tmNode.rawNode)) {
                expandedKeys.push(tmNode.key)
              }
            })
            return expandedKeys
          })()
        : treeMateRef.value.getNonLeafKeys()
      : props.defaultExpandedRowKeys
  )
  const controlledExpandedRowKeysRef = toRef(props, 'expandedRowKeys')
  const stickyExpandedRowsRef = toRef(props, 'stickyExpandedRows')
  const mergedExpandedRowKeysRef = useMergedState(
    controlledExpandedRowKeysRef,
    uncontrolledExpandedRowKeysRef
  )
  function doUpdateExpandedRowKeys(expandedKeys: RowKey[]): void {
    const {
      onUpdateExpandedRowKeys,
      'onUpdate:expandedRowKeys': _onUpdateExpandedRowKeys
    } = props
    if (onUpdateExpandedRowKeys) {
      call(onUpdateExpandedRowKeys, expandedKeys)
    }
    if (_onUpdateExpandedRowKeys) {
      call(_onUpdateExpandedRowKeys, expandedKeys)
    }
    uncontrolledExpandedRowKeysRef.value = expandedKeys
  }
  return {
    stickyExpandedRowsRef,
    mergedExpandedRowKeysRef,
    renderExpandRef,
    expandableRef,
    doUpdateExpandedRowKeys
  }
}
