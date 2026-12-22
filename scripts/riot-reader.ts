import { readFileSync } from 'node:fs'
import type { Plugin } from 'vite'

// Keep large assets out of the app shell and the portable fictional demo.
// Even in development the OCR worker reads only from this installation.
const files = new Map([
  ['read.js', 'src/screen-worker.js'],
  ['tesseract-core-lstm.js', 'node_modules/tesseract.js-core/tesseract-core-lstm.js'],
  ['tesseract-core-lstm.wasm', 'node_modules/tesseract.js-core/tesseract-core-lstm.wasm'],
  ['court.bin', 'node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz'],
])
export function readerAssets(): Plugin {
  return {
    name: 'riot-reader',
    generateBundle() {
      for (const [name, file] of files)
        this.emitFile({ type: 'asset', fileName: 'reader/' + name, source: readFileSync(file) })
    },
    configureServer(server) {
      for (const [name, file] of files)
        server.middlewares.use('/reader/' + name, (_req, res) => {
          res.setHeader(
            'Content-Type',
            name.endsWith('.js')
              ? 'text/javascript'
              : name.endsWith('.wasm')
                ? 'application/wasm'
                : 'application/octet-stream',
          )
          res.end(readFileSync(file))
        })
    },
  }
}
