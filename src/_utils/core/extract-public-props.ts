import type { ExtractPropTypes } from 'vue'

type RemoveReadonly<T> = {
  -readonly [key in keyof T]: T[key]
}

export type ExtractPublicPropTypes<T> = Omit<
  Partial<RemoveReadonly<ExtractPropTypes<T>>>,
  | 'theme'
  | Extract<keyof T, `internal${string}`>
>
