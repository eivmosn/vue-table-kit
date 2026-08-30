import antfu from '@antfu/eslint-config'

export default antfu(
  {
    rules: {
      'style/comma-dangle': 'off',
      'regexp/prefer-character-class': 'off',
      'regexp/no-unused-capturing-group': 'off',
      'perfectionist/sort-exports': 'off',
      'import/first': 'off',
      'import/newline-after-import': 'off'
    }
  },
  {
    ignores: ['node_modules', 'dist', 'es', 'lib', 'site']
  },
  {
    files: ['src/**/*.tsx'],
    rules: {
      'unused-imports/no-unused-imports': 'off'
    }
  },
  {
    files: ['src/**/*.{ts,tsx,vue}'],
    rules: {
      'style/multiline-ternary': 'off',
      'style/max-statements-per-line': 'off',
      'style/comma-dangle': 'off',
      'style/quote-props': 'off',
      'jsdoc/require-returns-description': 'off',
      'jsdoc/check-param-names': 'off'
    }
  }
)
