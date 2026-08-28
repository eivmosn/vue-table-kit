import type {
  GetPathOptions,
  Key,
  MergedPath,
  TreeMate,
  TreeNode
} from './interface'

export function getPath<R, G, I, T extends boolean>(
  key: Key | null | undefined,
  { includeGroup = false as any, includeSelf = true }: GetPathOptions<T>,
  treeMate: TreeMate<R, G, I>
): T extends true ? MergedPath<R, G> : MergedPath<R, R> {
  const treeNodeMap = treeMate.treeNodeMap
  let treeNode
    = key === null || key === undefined ? null : treeNodeMap.get(key) ?? null
  const mergedPath: MergedPath<R, G> = {
    keyPath: [],
    treeNodePath: [],
    treeNode: treeNode as TreeNode<R, G> | null
  }
  if (treeNode?.ignored) {
    mergedPath.treeNode = null
    return mergedPath as any
  }
  // Collect keys in the same pass to avoid a second map over the path that
  // would re-trigger the `key` getter for every node.
  const keyPath: Key[] = []
  while (treeNode) {
    if (!treeNode.ignored && (includeGroup || !treeNode.isGroup)) {
      mergedPath.treeNodePath.push(treeNode as any)
      keyPath.push(treeNode.key)
    }
    treeNode = treeNode.parent as any
  }
  mergedPath.treeNodePath.reverse()
  keyPath.reverse()
  if (!includeSelf) {
    mergedPath.treeNodePath.pop()
    keyPath.pop()
  }
  mergedPath.keyPath = keyPath
  return mergedPath as any
}
