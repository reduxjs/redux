import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import ts from 'typescript'

// Exercise the packed artifact outside the repository's source aliases.
const tarball = resolve(process.argv[2] ?? 'package.tgz')
const directory = mkdtempSync(join(tmpdir(), 'redux-package-'))
try {
  const packageDirectory = join(directory, 'node_modules', 'redux')
  mkdirSync(packageDirectory, { recursive: true })
  execFileSync('tar', [
    '-xzf',
    tarball,
    '-C',
    packageDirectory,
    '--strip-components=1'
  ])

  // Import and require must share the same module instance, including stateful exports.
  execFileSync(
    process.execPath,
    [
      '--input-type=module',
      '--eval',
      `
    import assert from 'node:assert/strict'
    import { createRequire } from 'node:module'
    import * as redux from 'redux'
    const require = createRequire(import.meta.url)
    const required = require('redux')
    assert.equal(required.createStore, redux.createStore)
    assert.equal(require('redux/package.json').name, 'redux')
    const store = required.createStore((state = 0, action) => action.type === 'increment' ? state + 1 : state)
    store.dispatch({ type: 'increment' })
    assert.equal(store.getState(), 1)
  `
    ],
    { cwd: directory, stdio: 'inherit' }
  )

  // Metadata fallback is used by Metro with exports disabled and older resolvers.
  const manifest = JSON.parse(
    readFileSync(join(packageDirectory, 'package.json'), 'utf8')
  )
  assert.equal(manifest.main, 'dist/redux.mjs')
  assert.equal(manifest.types, 'dist/redux.d.mts')
  assert.equal(manifest.type, undefined)
  assert.equal(manifest.module, undefined)
  assert.deepEqual(manifest.exports['.'], {
    types: './dist/redux.d.mts',
    default: './dist/redux.mjs'
  })

  /** @type {[string, import('typescript').CompilerOptions][]} */
  const resolutionModes = [
    [
      'node10',
      {
        moduleResolution: ts.ModuleResolutionKind.Node10,
        module: ts.ModuleKind.CommonJS
      }
    ],
    [
      'nodenext',
      {
        moduleResolution: ts.ModuleResolutionKind.NodeNext,
        module: ts.ModuleKind.NodeNext
      }
    ],
    [
      'bundler',
      {
        moduleResolution: ts.ModuleResolutionKind.Bundler,
        module: ts.ModuleKind.ESNext
      }
    ]
  ]
  for (const [name, options] of resolutionModes) {
    const filename = join(directory, `${name}.mts`)
    writeFileSync(
      filename,
      `
      import { createStore, type Store } from 'redux'
      const store: Store<number> = createStore((state = 0) => state)
      const value: number = store.getState()
    `
    )
    const program = ts.createProgram([filename], {
      ...options,
      target: ts.ScriptTarget.ES2020,
      strict: true,
      noEmit: true,
      types: [],
      // TypeScript 6 deprecates node10 but consumers still use this fallback.
      ignoreDeprecations: '6.0'
    })
    const diagnostics = ts.getPreEmitDiagnostics(program)
    assert.equal(
      diagnostics.length,
      0,
      `${name}: ${ts.formatDiagnosticsWithColorAndContext(diagnostics, {
        getCanonicalFileName: filename => filename,
        getCurrentDirectory: () => directory,
        getNewLine: () => '\n'
      })}`
    )
  }
  console.log(
    'Packed Redux: import/require identity, metadata fallbacks, and three TypeScript resolution modes passed'
  )
} finally {
  rmSync(directory, { recursive: true, force: true })
}
