import { strict as assert } from 'node:assert'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { build } from 'vite'
import { alertWorker } from '../scripts/alert-worker.js'

test('offline downloads only request emitted files when two views share a stylesheet', async () => {
  const root = mkdtempSync(join(tmpdir(), 'riot-offline-'))
  try {
    writeFileSync(join(root, 'index.html'), '<script type="module" src="/app.js"></script>')
    writeFileSync(join(root, 'app.js'), "window.views = [() => import('./one'), () => import('./two')]")
    for (const view of ['one', 'two']) {
      writeFileSync(join(root, view + '.js'), `import './shared.css'; export const title = '${view}'`)
    }
    writeFileSync(join(root, 'shared.css'), '.court { display: grid }')
    const result = await build({
      root,
      configFile: false,
      logLevel: 'silent',
      plugins: [alertWorker()],
      build: { write: false },
    })
    assert.ok('output' in result)
    const worker = result.output.find((item) => item.fileName === 'alerts.js')
    assert.ok(worker?.type === 'asset')
    const list = /const files = (\[.*\])/.exec(String(worker.source))
    assert.ok(list)
    const needed: string[] = JSON.parse(list[1])
    const emitted = result.output
      .map((item) => '/' + item.fileName)
      .filter((file) => /\.(css|js)$/.test(file) && file.startsWith('/assets/'))
    assert.ok(emitted.some((file) => file.endsWith('.css')))
    assert.ok(emitted.some((file) => file.endsWith('.js')))
    assert.deepEqual(needed.sort(), emitted.sort())
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
