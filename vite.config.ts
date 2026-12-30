import { defineConfig } from 'vite'

export default defineConfig(({ mode }) => ({
  base: './',
  plugins:
    mode === 'embedded'
      ? [
          {
            // Opaque iframes have no Web Storage. Remove Phaser's unused capability
            // probe as well as excluding the game's save adapter from that build.
            name: 'embedded-no-persistence',
            enforce: 'pre',
            transform(code, id) {
              if (!/phaser\/(dist\/phaser(\.esm)?|src\/device\/Features)\.js$/.test(id)) return
              return code
                .replace(
                  /try\s*\{\s*Features\.localStorage\s*=\s*!!localStorage\.getItem;\s*\}\s*catch\s*\(error\)\s*\{\s*Features\.localStorage\s*=\s*false;\s*\}/,
                  ''
                )
                .replace(/^\s*localStorage: false,\s*$/m, '')
            },
          },
        ]
      : [],
  build: {
    target: 'es2021',
    chunkSizeWarningLimit: 1600,
    rollupOptions: { output: { manualChunks: { phaser: ['phaser'] } } },
  },
}))
