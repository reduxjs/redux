import * as babel from '@babel/core'
import type { Plugin } from 'rolldown'
import type { UserConfig } from 'tsdown'
import { defineConfig } from 'tsdown'
import type { MangleErrorsPluginOptions } from './scripts/mangleErrors.mjs'
import { mangleErrorsPlugin } from './scripts/mangleErrors.mjs'

// Extract error strings, replace them with error codes, and write messages to a file
const mangleErrorsTransform: Plugin = {
  name: mangleErrorsPlugin.name,
  transform: {
    filter: { id: /\.tsx?$/ },
    async handler(code, id) {
      try {
        const res = await babel.transformAsync(code, {
          filename: id,
          babelrc: false,
          configFile: false,
          sourceMaps: true,
          parserOpts: {
            plugins: ['typescript']
          },
          plugins: [
            [
              mangleErrorsPlugin,
              { minify: false } satisfies MangleErrorsPluginOptions
            ]
          ]
        })

        if (res == null) {
          throw new Error('Babel transformAsync returned null')
        }

        return {
          code: res.code!,
          map: res.map!
        }
      } catch (err) {
        console.error('Babel mangleErrors error: ', err)
        return null
      }
    }
  }
}

export default defineConfig((options): UserConfig[] => {
  const commonOptions = {
    entry: {
      redux: 'src/index.ts'
    },
    plugins: [mangleErrorsTransform],
    sourcemap: true,
    // `pnpm clean` already removes `dist/`; letting each of the builds clean
    // would race them against each other.
    clean: false,
    hash: false,
    report: false,
    target: ['esnext'],
    tsconfig: 'tsconfig.build.json',
    dts: false,
    // esbuild dropped JSDoc from the bundles; Rolldown keeps it by default,
    // which inflates every output file several times over. Legal and
    // annotation comments stay so `@__PURE__` survives for consumers.
    outputOptions: {
      comments: { jsdoc: false }
    },
    ...options
  } satisfies UserConfig

  return [
    // Standard ESM, embedded `process.env.NODE_ENV` checks
    {
      ...commonOptions,
      name: 'Modern ESM',
      format: ['esm'],
      outExtensions: () => ({ js: '.mjs' })
    },
    {
      ...commonOptions,
      name: 'Type definitions',
      format: ['esm'],
      dts: { emitDtsOnly: true, sourcemap: false },
      outExtensions: () => ({ dts: '.d.mts' })
    }
  ]
})
