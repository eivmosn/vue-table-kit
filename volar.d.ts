declare module 'vue' {
  export interface GlobalComponents {
    DataTable: (typeof import('@table-kit/vue'))['DataTable']
  }
}

export {}
