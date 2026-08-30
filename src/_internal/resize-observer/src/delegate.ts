type ResizeHandler = (entry: ResizeObserverEntry) => void

/**
 * 共享的 ResizeObserver 委托器。
 *
 * 原生 ResizeObserver 每个实例有自己的回调队列；用一个共享单例 + 元素到
 * handler 的映射，可避免为每个被观察元素各自创建 observer，并统一管理
 * observe / unobserve 生命周期。
 *
 * observer 在首次注册时惰性创建：既保持浏览器行为不变，也让 SSR / 无 DOM
 * 环境（没有 ResizeObserver）下可以安全 import 本模块。
 */
class ResizeObserverDelegate {
  private readonly elHandlersMap = new Map<Element, ResizeHandler>()
  private observer: ResizeObserver | null = null

  constructor() {
    this.handleResize = this.handleResize.bind(this)
  }

  private ensureObserver(): ResizeObserver | null {
    if (this.observer === null && typeof ResizeObserver !== 'undefined')
      this.observer = new ResizeObserver(this.handleResize)
    return this.observer
  }

  private handleResize(entries: ResizeObserverEntry[]): void {
    for (const entry of entries) {
      const handler = this.elHandlersMap.get(entry.target)
      if (handler !== undefined)
        handler(entry)
    }
  }

  registerHandler(el: Element, handler: ResizeHandler): void {
    this.elHandlersMap.set(el, handler)
    this.ensureObserver()?.observe(el)
  }

  unregisterHandler(el: Element): void {
    if (!this.elHandlersMap.has(el))
      return
    this.elHandlersMap.delete(el)
    this.ensureObserver()?.unobserve(el)
  }
}

export default new ResizeObserverDelegate()
