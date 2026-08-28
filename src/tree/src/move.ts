import type { GetPrevNextOptions, TreeNode } from './interface'

export function getFirstAvailableNode<R, G, I>(
  nodes: Array<TreeNode<R, G, I>>
): TreeNode<R> | null {
  if (nodes.length === 0)
    return null
  const node = nodes[0]
  if (node.isGroup || node.ignored || node.disabled) {
    return node.getNext()
  }
  return (node as unknown) as TreeNode<R>
}

function rawGetNext(node: TreeNode, loop: boolean): TreeNode | null {
  const sibs = node.siblings
  const { index } = node
  if (loop) {
    return sibs[(index + 1) % sibs.length]
  }
  else {
    if (index === sibs.length - 1)
      return null
    return sibs[index + 1]
  }
}

function rawGetPrev(node: TreeNode, loop: boolean): TreeNode | null {
  const sibs = node.siblings
  const { index } = node
  if (loop) {
    return sibs[(index - 1 + sibs.length) % sibs.length]
  }
  else {
    if (index === 0)
      return null
    return sibs[index - 1]
  }
}

function rawGetParent(node: TreeNode): TreeNode | null {
  return node.parent
}

// Reversed-direction flag for getChild, avoids allocating a `{ reverse }`
// object on every move() call.
function getChild(node: TreeNode, reverse: boolean): TreeNode | null {
  const { children } = node
  if (children) {
    const { length } = children
    const start = reverse ? length - 1 : 0
    const end = reverse ? -1 : length
    const delta = reverse ? -1 : 1
    for (let i = start; i !== end; i += delta) {
      const child = children[i]
      if (!child.disabled && !child.ignored) {
        if (child.isGroup) {
          const childInGroup = getChild(child, reverse)
          if (childInGroup !== null)
            return childInGroup
        }
        else {
          return child
        }
      }
    }
  }
  return null
}

function move(
  fromNode: TreeNode,
  dir: 'prev' | 'next',
  { loop = false, includeDisabled = false }: GetPrevNextOptions = {}
): TreeNode | null {
  const reverse = dir === 'prev'
  const iterate = reverse ? rawGetPrev : rawGetNext
  // Iterative DFS with an explicit stack: replaces the recursive `traverse`
  // closure (which allocated a closure + options object on every call) and
  // avoids call-stack growth on very deep trees.
  let node: TreeNode | null = fromNode
  let met = false
  for (;;) {
    if (node === null)
      return null
    if (node === fromNode) {
      if (!met) {
        met = true
      }
      else if (!fromNode.disabled && !fromNode.isGroup) {
        return fromNode as TreeNode
      }
    }
    else if (
      (!node.disabled || includeDisabled)
      && !node.ignored
      && !node.isGroup
    ) {
      return node
    }
    if (node.isGroup) {
      const child = getChild(node, reverse)
      if (child !== null) {
        node = child
        continue
      }
      node = iterate(node, loop)
    }
    else {
      const nextNode = iterate(node, false)
      if (nextNode !== null) {
        node = nextNode
      }
      else {
        const parent = rawGetParent(node)
        if (parent?.isGroup) {
          node = iterate(parent, loop)
        }
        else if (loop) {
          node = iterate(node, true)
        }
        else {
          node = null
        }
      }
    }
  }
}

export const moveMethods: Pick<
  TreeNode,
'getChild' | 'getNext' | 'getParent' | 'getPrev'
> = {
  getChild(this: TreeNode) {
    if (this.ignored)
      return null
    return getChild(this, false)
  },
  getParent(this: TreeNode) {
    const { parent } = this
    if (parent?.isGroup) {
      return parent.getParent()
    }
    return parent
  },
  getNext(this: TreeNode, options: GetPrevNextOptions = {}) {
    return move(this, 'next', options)
  },
  getPrev(this: TreeNode, options: GetPrevNextOptions = {}) {
    return move(this, 'prev', options)
  }
}
