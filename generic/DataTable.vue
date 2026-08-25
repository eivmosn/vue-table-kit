<script
  setup
  lang="ts"
  generic="T extends DataTableRowData = DataTableRowData"
>
import type {
  DataTableColumns,
  DataTableCreateRowKey,
  DataTableProps,
  DataTableRowData
} from '@table-kit/vue'
import { DataTable } from '@table-kit/vue'

type GenericDataTableProps = Omit<
  DataTableProps,
  'columns' | 'data' | 'rowKey'
> & {
  columns?: DataTableColumns<T>
  data?: T[]
  rowKey?: DataTableCreateRowKey<T>
}

defineProps<GenericDataTableProps>()
</script>

<template>
  <DataTable v-bind="$props">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps || {}" />
    </template>
  </DataTable>
</template>
