import assert from 'node:assert/strict'
import {
  appendFileSync,
  existsSync,
  readFileSync,
  writeFileSync
} from 'node:fs'
import { basename, join, resolve } from 'node:path'

// Adapt the pinned RTK 2 consumer fixtures to Redux 6's ESM-only artifact.
const directory = resolve(process.argv[2])
const settingsPath = join(directory, 'pnpm-workspace.yaml')
const settings = readFileSync(settingsPath, 'utf8')
assert.ok(!/^overrides:/m.test(settings), 'Fixture already declares overrides')
// Every transitive consumer must use the tarball, including RTK's Redux dependency.
appendFileSync(settingsPath, '\noverrides:\n  redux: file:./package.tgz\n')

const snapshotPath = join(directory, 'bundled-modules.snapshot.txt')
if (existsSync(snapshotPath)) {
  const snapshot = readFileSync(snapshotPath, 'utf8')
  assert.ok(snapshot.split('\n').includes('redux/dist/redux.mjs'))
  // All other package resolution expectations remain unchanged.
  writeFileSync(
    snapshotPath,
    snapshot.replace(/^redux\/dist\/cjs\/\*\r?\n/m, '')
  )
}

if (basename(directory) === 'node') {
  const packagePath = join(directory, 'package.json')
  const manifest = JSON.parse(readFileSync(packagePath, 'utf8'))
  assert.equal(
    manifest.scripts.test,
    'pnpm test:esm && pnpm test:require-esm && pnpm test:require-cjs'
  )
  // The last RTK 2 test disables require(esm), which Redux 6 requires.
  // Normal synchronous require is exercised by our test-esm-package matrix.
  manifest.scripts.test = 'pnpm test:esm && pnpm test:require-esm'
  writeFileSync(packagePath, JSON.stringify(manifest, null, 2) + '\n')
}

if (['react-native', 'expo'].includes(basename(directory))) {
  const configPath = join(directory, 'jest.config.ts')
  const config = readFileSync(configPath, 'utf8')
  const marker = '  verbose: true,'
  assert.equal(config.split(marker).length, 2)
  // Jest 29 cannot natively require ESM; transpile the .mjs artifact with Babel.
  writeFileSync(
    configPath,
    config.replace(
      marker,
      () => `${marker}
  transform: {
    '^.+\\\\.[jt]sx?$': 'babel-jest',
    '^.+\\\\.mjs$': 'babel-jest',
  },`
    )
  )
}
