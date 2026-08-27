type ResizeHandler = (entry: ResizeObserverEntry) => void

/**
 * 共享的 ResizeObserver 委托器。
 *
 * 原生 ResizeObserver 每个实例有自己的回调队列；用一个共享单例 + 元素到
 * handler 的映射，可避免为每个被观察元素各自创建 observer，并统一管理
 * observe / unobserve 生命周期。
 */
class ResizeObserverDelegate {
  private readonly elHandlersMap = new Map<Element, ResizeHandler>()
  private readonly observer: ResizeObserver

  constructor() {
    this.handleResize = this.handleResize.bind(this)
    this.observer = new ResizeObserver(this.handleResize)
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
    this.observer.observe(el)
  }

  unregisterHandler(el: Element): void {
    if (!this.elHandlersMap.has(el))
      return
    this.elHandlersMap.delete(el)
    this.observer.unobserve(el)
  }
}

export default new ResizeObserverDelegate()
