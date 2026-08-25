import { cB } from '../../../_utils/cssr'

// vars:
// --i-font-size
// --i-text-color
export default cB('empty', `
  display: flex;
  flex-direction: column;
  align-items: center;
  font-size: var(--i-font-size);
  color: var(--i-text-color);
`)
