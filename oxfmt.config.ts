import { defineConfig } from 'oxfmt'

export default defineConfig({
  printWidth: 100,
  semi: false,
  singleQuote: true,
  endOfLine: 'lf',
  ignorePatterns: ['node_modules', '.*/', 'coverage/', 'dist/', 'build/', 'test-results/', 'data/'],
})
