import type { ComputedRef } from 'vue'
import type { TreeMate } from '../../../tree/src'
import type {
  DataTableSetupProps,
  InternalRowData,
  RowData,
  RowKey,
  TableSelectionColumn,
  TmNode
} from '../interface'
import { computed, ref } from 'vue'
import { call } from '../../../_utils'

export function useCheck(
  props: DataTableSetupProps,
  data: {
    selectionColumnRef: ComputedRef<TableSelectionColumn | null>
    dataNodesRef: ComputedRef<TmNode[]>
    treeMateRef: ComputedRef<TreeMate<InternalRowData>>
  }
) {
  const { dataNodesRef, treeMateRef, selectionColumnRef } = data
  const uncontrolledCheckedRowKeysRef = ref(props.defaultCheckedRowKeys)
  const mergedCheckState = computed(() => {
    const { checkedRowKeys } = props
    const sourceKeys
      = checkedRowKeys === undefined
        ? uncontrolledCheckedRowKeysRef.value
        : checkedRowKeys
    if (selectionColumnRef.value?.multiple === false) {
      return {
        checkedKeys: sourceKeys.slice(0, 1),
        indeterminateKeys: []
      }
    }
    return treeMateRef.value.getCheckedKeys(sourceKeys, {
      cascade: props.cascade,
      allowNotLoaded: props.allowCheckingNotLoaded
    })
  })

  const mergedCheckedRowKeysRef = computed(
    () => mergedCheckState.value.checkedKeys
  )
  const mergedInderminateRowKeysRef = computed(
    () => mergedCheckState.value.indeterminateKeys
  )
  const mergedCheckedRowKeySetRef = computed(() => {
    return new Set(mergedCheckedRowKeysRef.value)
  })
  const mergedInderminateRowKeySetRef = computed(() => {
    return new Set(mergedInderminateRowKeysRef.value)
  })
  const countOfCurrentDataCheckedRowsRef = computed(() => {
    const { value: mergedCheckedRowKeySet } = mergedCheckedRowKeySetRef
    return dataNodesRef.value.reduce((total, tmNode) => {
      const { key, disabled } = tmNode
      return total + (!disabled && mergedCheckedRowKeySet.has(key) ? 1 : 0)
    }, 0)
  })
  const countOfCurrentDataDisabledRowsRef = computed(() => {
    return dataNodesRef.value.filter(item => item.disabled).length
  })
  const someRowsCheckedRef = computed(() => {
    const { length } = dataNodesRef.value
    const { value: mergedInderminateRowKeySet } = mergedInderminateRowKeySetRef
    return (
      (countOfCurrentDataCheckedRowsRef.value > 0
        && countOfCurrentDataCheckedRowsRef.value
        < length - countOfCurrentDataDisabledRowsRef.value)
      || dataNodesRef.value.some(rowData =>
        mergedInderminateRowKeySet.has(rowData.key)
      )
    )
  })
  const allRowsCheckedRef = computed(() => {
    const { length } = dataNodesRef.value
    return (
      countOfCurrentDataCheckedRowsRef.value !== 0
      && countOfCurrentDataCheckedRowsRef.value
      === length - countOfCurrentDataDisabledRowsRef.value
    )
  })
  const headerCheckboxDisabledRef = computed(() => {
    return dataNodesRef.value.length === 0
  })
  function doUpdateCheckedRowKeys(
    keys: RowKey[],
    row: RowData | undefined,
    action: 'check' | 'uncheck' | 'checkAll' | 'uncheckAll'
  ): void {
    const {
      'onUpdate:checkedRowKeys': _onUpdateCheckedRowKeys,
      onUpdateCheckedRowKeys
    } = props
    const rows: InternalRowData[] = []
    const {
      value: { getNode }
    } = treeMateRef
    keys.forEach((key) => {
      const row = getNode(key)?.rawNode
      // 受控跨页勾选时，当前数据集可能不包含其它页的 key。
      // 回调中的 rows 只返回当前已加载的数据，避免把 undefined 泄漏给调用方。
      if (row)
        rows.push(row)
    })
    if (_onUpdateCheckedRowKeys) {
      call(_onUpdateCheckedRowKeys, keys, rows, { row, action })
    }
    if (onUpdateCheckedRowKeys) {
      call(onUpdateCheckedRowKeys, keys, rows, { row, action })
    }
    uncontrolledCheckedRowKeysRef.value = keys
  }
  function doCheck(
    rowKey: RowKey | RowKey[],
    single: boolean = false,
    rowInfo: RowData
  ): void {
    if (props.loading)
      return
    if (single) {
      doUpdateCheckedRowKeys(
        Array.isArray(rowKey) ? rowKey.slice(0, 1) : [rowKey],
        rowInfo,
        'check'
      )
      return
    }
    doUpdateCheckedRowKeys(
      treeMateRef.value.check(rowKey, mergedCheckedRowKeysRef.value, {
        cascade: props.cascade,
        allowNotLoaded: props.allowCheckingNotLoaded
      }).checkedKeys,
      rowInfo,
      'check'
    )
  }
  function doUncheck(rowKey: RowKey | RowKey[], rowInfo: RowData): void {
    if (props.loading)
      return
    doUpdateCheckedRowKeys(
      treeMateRef.value.uncheck(rowKey, mergedCheckedRowKeysRef.value, {
        cascade: props.cascade,
        allowNotLoaded: props.allowCheckingNotLoaded
      }).checkedKeys,
      rowInfo,
      'uncheck'
    )
  }
  function doCheckAll(): void {
    const { value: column } = selectionColumnRef
    if (!column || props.loading)
      return
    const rowKeysToCheck: RowKey[] = []
    dataNodesRef.value.forEach((tmNode) => {
      if (!tmNode.disabled) {
        rowKeysToCheck.push(tmNode.key)
      }
    })
    // alway cascade, to emit correct row keys
    doUpdateCheckedRowKeys(
      treeMateRef.value.check(rowKeysToCheck, mergedCheckedRowKeysRef.value, {
        cascade: true,
        allowNotLoaded: props.allowCheckingNotLoaded
      }).checkedKeys,
      undefined,
      'checkAll'
    )
  }
  function doUncheckAll(): void {
    const { value: column } = selectionColumnRef
    if (!column || props.loading)
      return
    const rowKeysToUncheck: RowKey[] = []
    dataNodesRef.value.forEach((tmNode) => {
      if (!tmNode.disabled) {
        rowKeysToUncheck.push(tmNode.key)
      }
    })
    // alway cascade, to emit correct row keys
    doUpdateCheckedRowKeys(
      treeMateRef.value.uncheck(
        rowKeysToUncheck,
        mergedCheckedRowKeysRef.value,
        {
          cascade: true,
          allowNotLoaded: props.allowCheckingNotLoaded
        }
      ).checkedKeys,
      undefined,
      'uncheckAll'
    )
  }
  return {
    mergedCheckedRowKeySetRef,
    mergedCheckedRowKeysRef,
    mergedInderminateRowKeySetRef,
    someRowsCheckedRef,
    allRowsCheckedRef,
    headerCheckboxDisabledRef,
    doUpdateCheckedRowKeys,
    doCheckAll,
    doUncheckAll,
    doCheck,
    doUncheck
  }
}
