import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    globals: true,
    dir: 'test',
    alias: {
      redux: fileURLToPath(
        new URL(
          process.env.TEST_DIST ? 'node_modules/redux' : 'src/index.ts',
          import.meta.url
        )
      ),

      // this mapping is disabled as we want `dist` imports in the tests only to be used for "type-only" imports which don't play a role for jest
      '@internal': fileURLToPath(new URL('src', import.meta.url))
    }
  }
})
