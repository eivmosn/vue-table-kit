import { describe, expect, it } from 'vitest'
import { SubtreeNotLoadedError } from '../check'
import { createTreeMate } from '../index'
import {
  asyncBasicTree,
  asyncCascadeTree,
  disabledNodeTestTree
} from './async-check-data/index'
import { expectCheckedStatusSame } from './test-utils'

describe('async-check', () => {
  describe('#check (async)', () => {
    it('doesn\'t throw error when subtree is loaded', () => {
      const treeMate = createTreeMate(disabledNodeTestTree)
      let error = null
      try {
        expectCheckedStatusSame(treeMate.check('0-0-0', []), {
          checkedKeys: ['0-0-0', '0-0-0-0', '0-0-0-1'],
          indeterminateKeys: []
        })
        expectCheckedStatusSame(treeMate.check('0-0-0-0', []), {
          checkedKeys: ['0-0-0-0'],
          indeterminateKeys: ['0-0-0']
        })
      }
      catch (err) {
        error = err
      }
      expect(error).toBeFalsy()
    })
    it('throws error when subtree is not loaded', () => {
      const treeMate = createTreeMate(disabledNodeTestTree)
      let error = null
      try {
        treeMate.check('0', [])
      }
      catch (err) {
        error = err
      }
      expect(error instanceof SubtreeNotLoadedError).toBeTruthy()
    })
  })
  describe('#uncheck (async)', () => {
    it('doesn\'t throw error when subtree is loaded', () => {
      const treeMate = createTreeMate(disabledNodeTestTree)
      let error = null
      try {
        expectCheckedStatusSame(
          treeMate.uncheck('0-0-0', ['0-0-0', '0-0-0-0', '0-0-0-1']),
          {
            checkedKeys: [],
            indeterminateKeys: []
          }
        )
        expectCheckedStatusSame(
          treeMate.uncheck('0-0-0-0', ['0-0-0', '0-0-0-0', '0-0-0-1']),
          {
            checkedKeys: ['0-0-0-1'],
            indeterminateKeys: ['0-0-0']
          }
        )
      }
      catch (err) {
        error = err
      }
      expect(error).toBeFalsy()
    })
    it('works when essential node is loaded', () => {
      const treeMate = createTreeMate(asyncCascadeTree)
      expectCheckedStatusSame(treeMate.uncheck('0', ['4']), {
        checkedKeys: [],
        indeterminateKeys: []
      })
    })
  })
  describe('#getCheckedKeys (async)', () => {
    it('do not check when nothing is checked', () => {
      const treeMate = createTreeMate(asyncBasicTree)
      expectCheckedStatusSame(treeMate.getCheckedKeys([]), {
        checkedKeys: [],
        indeterminateKeys: []
      })
    })
    it('do check keys which is loaded', () => {
      const treeMate = createTreeMate(disabledNodeTestTree)
      expectCheckedStatusSame(treeMate.getCheckedKeys(['0-0-0-0']), {
        checkedKeys: ['0-0-0-0'],
        indeterminateKeys: ['0-0-0']
      })
      expectCheckedStatusSame(treeMate.getCheckedKeys(['0-0-0-0', '0-0-0-1']), {
        checkedKeys: ['0-0-0', '0-0-0-0', '0-0-0-1'],
        indeterminateKeys: []
      })
    })
    it('throws error when subtree is not loaded', () => {
      const treeMate = createTreeMate(asyncBasicTree)
      let error = null
      try {
        expectCheckedStatusSame(treeMate.getCheckedKeys(['0']), {
          checkedKeys: [],
          indeterminateKeys: []
        })
      }
      catch (err) {
        error = err
      }
      expect(error instanceof SubtreeNotLoadedError).toBeTruthy()
    })
    it('does not throw when allowNotLoaded is true', () => {
      const treeMate = createTreeMate(asyncBasicTree)
      let error = null
      try {
        const result = treeMate.getCheckedKeys(['0'], {
          cascade: true,
          allowNotLoaded: true
        })
        // allowNotLoaded 时未加载子树不抛错，其键也会被扩展进结果
        expectCheckedStatusSame(result, {
          checkedKeys: ['0', '1'],
          indeterminateKeys: []
        })
      }
      catch (err) {
        error = err
      }
      expect(error).toBeFalsy()
    })
  })
  describe('#getCheckedKeys (async cascade)', () => {
    it('it should get the same state', () => {
      const treeMate = createTreeMate(asyncCascadeTree)
      expectCheckedStatusSame(
        treeMate.getCheckedKeys(['4'], { cascade: true, checkStrategy: 'child' }),
        {
          checkedKeys: ['4'],
          indeterminateKeys: ['0', '2']
        }
      )
    })
  })
})
