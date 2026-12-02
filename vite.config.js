import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// After `vite build` this plugin fills two placeholders in dist/sw.js:
//   "__PRECACHE_URLS__"  -> list of every built file (JS/CSS with hashes, index.html, icons, fonts, the bot worker…)
//   "__BUILD_VERSION__"  -> hash of all those files; it changes whenever any file changes,
//                           so each deploy gets a new cache name and the browser sees a new Service Worker.
function serviceWorkerManifest() {
  let outDir = 'dist'

  function listFiles(dir) {
    return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const path = join(dir, entry.name)
      return entry.isDirectory() ? listFiles(path) : [path]
    })
  }

  return {
    name: 'service-worker-manifest',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      const swPath = join(outDir, 'sw.js')
      // this hook also runs for the Web Worker sub-build; only the main build has dist/sw.js
      if (!existsSync(swPath)) return
      const files = listFiles(outDir)
        .map((file) => relative(outDir, file).split(sep).join('/'))
        .filter((file) => file !== 'sw.js' && !file.endsWith('.map') && !file.endsWith('.DS_Store') && file !== '404.html')
        .sort()

      const hash = createHash('sha256')
      hash.update(readFileSync(swPath)) // a change in the service worker itself is a new version too
      for (const file of files) {
        hash.update(file)
        hash.update(readFileSync(join(outDir, file)))
      }
      const version = hash.digest('hex').slice(0, 10)

      const sw = readFileSync(swPath, 'utf8')
        .replace('["__PRECACHE_URLS__"]', JSON.stringify(files, null, 2))
        .replace('"__BUILD_VERSION__"', JSON.stringify(version)) // the quoted constant, not the comment
      writeFileSync(swPath, sw)

      console.log(`\nService Worker: version ${version}, ${files.length} files pre-cached`)
    },
  }
}

export default defineConfig({
  plugins: [react(), serviceWorkerManifest()],
  base: '/togyz-qumalaq/', // GitHub Pages: https://zhantoresh.github.io/togyz-qumalaq/
  worker: { format: 'es' }, // the bot runs in a module Web Worker
  build: {
    // libraries in their own files: they change rarely, so browsers and the service worker keep them cached
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'firebase', test: /node_modules[\\/](@firebase|firebase)[\\/]/ },
            { name: 'react', test: /node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/ },
            { name: 'state', test: /node_modules[\\/](@reduxjs|react-redux|redux|immer|reselect|@tanstack)[\\/]/ },
          ],
        },
      },
    },
    chunkSizeWarningLimit: 700,
  },
  test: { environment: 'node', include: ['src/**/*.test.js'] },
})