/** 自动纵向滚动配置。speed 为滚动间隔（毫秒），scrollTop 为每次滚动像素。 */
export interface DataTableAutoScrollOptions {
  speed?: number
  scrollTop?: number
  loop?: boolean
  hoverable?: boolean
}
