// An isolated, one-shot reader. The host supplies static assets only. The
// screenshot is held in the worker's memory until it is terminated.
self.onmessage = async ({ data }) => {
  try {
    importScripts('./tesseract-core-lstm.js')
    const model = fetch('./court.bin', { credentials: 'omit', redirect: 'error' })
    const lib = await TesseractCore({ print: () => {}, printErr: () => {} })
    const response = await model
    if (!response.ok || !response.body) throw Error()
    const reader = response.body.pipeThrough(new DecompressionStream('gzip'))
    lib.FS.writeFile('/eng.traineddata', new Uint8Array(await new Response(reader).arrayBuffer()))
    lib.FS.writeFile('/input', new Uint8Array(data))
    const engine = new lib.TessBaseAPI()
    if (engine.Init('/', 'eng', 1)) throw Error()
    engine.SetVariable('user_defined_dpi', '145')
    engine.SetPageSegMode(6)
    if (engine.SetImageFile(1, 0)) throw Error()
    const text = engine.GetUTF8Text()
    engine.End()
    self.postMessage(text.slice(0, 12000))
  } catch {
    self.postMessage(null)
  }
}
