import { cB, cE, cM } from '../../../_utils/cssr'

export const cellTypeTagsStyle = cB('data-table-cell-tags', `
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
  max-width: 100%;
  vertical-align: middle;
`, [
  cE('item', 'max-width: 100%;')
])

/** Built-in cell type styles. Kept separate so new cell types can be added without growing the table core stylesheet. */
export const cellTypeStyle = cB('data-table-cell-tag', `
  display: inline-flex;
  align-items: center;
  justify-content: center;
  max-width: 100%;
  min-width: 40px;
  padding: 0 7px;
  border-radius: 3px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  vertical-align: middle;
  box-sizing: border-box;
  font-size: 12px;
`, [
  cM('bordered', 'border-color: currentColor;'),
  cM('default', 'color: #333639; background-color: #eeeeee;'),
  cM('primary', 'color: #2080f0; background-color: rgba(32, 128, 240, .14);'),
  cM('success', 'color: #18a058; background-color: rgba(24, 160, 88, .14);'),
  cM('warning', 'color: #f0a020; background-color: rgba(240, 160, 32, .16);'),
  cM('error', 'color: #d03050; background-color: rgba(208, 48, 80, .14);'),
  cM('info', 'color: #2080f0; background-color: rgba(32, 128, 240, .14);')
])

export default cellTypeStyle
