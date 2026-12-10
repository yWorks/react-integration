import { defineConfig } from 'tsdown'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const licenseBanner = `/*\n${readFileSync(new URL('./LICENSE', import.meta.url), 'utf8')}*/`

export default defineConfig({
  entry: [fileURLToPath(new URL('./index.ts', import.meta.url))],
  cwd: fileURLToPath(new URL('.', import.meta.url)),
  outDir: fileURLToPath(new URL('./dist', import.meta.url)),
  format: ['esm'],
  dts: {
    generator: 'tsc',
    dtsOnly: true,
    tsconfig: fileURLToPath(new URL('./tsconfig.json', import.meta.url)),
    compilerOptions: {
      noUncheckedSideEffectImports: false,
    },
    sourcemap: false,
    typecheck: true,
  },
  clean: false,
  banner: licenseBanner,
  outputOptions: {
    entryFileNames: '[name].js',
  },
  sourcemap: false,
  exports: false,
  report: false,
})
