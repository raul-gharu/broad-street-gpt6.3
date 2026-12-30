import { defineConfig } from 'vite'

export default defineConfig(({ mode }) => ({
  base: './',
  plugins:
    mode === 'embedded'
      ? [
          {
            // This pinned Phaser release includes optional mouse locking and
            // fullscreen adapters, even for Canvas games without mouse input.
            // Remove the unsupported adapters, including all DOM feature probes,
            // from the embedded build only. Do not change the standalone game.
            name: 'embedded-canvas-only',
            enforce: 'pre',
            transform(code, id) {
              if (!/phaser\/(dist\/phaser(\.esm)?|src\/device\/Features)\.js$/.test(id)) return
              return code
                .replace(
                  /try\s*\{\s*Features\.localStorage\s*=\s*!!localStorage\.getItem;\s*\}\s*catch\s*\(error\)\s*\{\s*Features\.localStorage\s*=\s*false;\s*\}/,
                  ''
                )
                .replace(/^\s*localStorage: false,\s*$/m, '')
                .replace(/^\s*Features\.pointerLock = .*;$/m, '')
                .replace(
                  /        if \(this\.pointerLock && mouse && !pointer\.wasTouch\)\s*\{[\s\S]*?\n        \}/,
                  ''
                )
                .replace(/        if \(Features\.pointerLock\)\s*\{[\s\S]*?\n        \}/g, '')
                .replace(/    (?:request|release)PointerLock: function \(\)\s*\{\s*\},/g, '')
                .replace(
                  /var Fullscreen = \{[\s\S]*?module\.exports = init\(\);/,
                  'module.exports = {available:false, active:false, keyboard:false};'
                )
                .replace(
                  /    onFullScreenChange: function \(\)\s*\{[\s\S]*?\n    \},/,
                  '    onFullScreenChange: function () {},'
                )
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
