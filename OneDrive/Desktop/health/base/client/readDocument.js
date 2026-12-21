import { createWorker } from 'tesseract.js'
import workerPath from 'tesseract.js/dist/worker.min.js?url'
import corePath from 'tesseract.js-core/tesseract-core-lstm.wasm.js?url'
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

export async function readDocument(file) {
  if (file.size > 8 * 1024 * 1024) throw Error('Maximum file size is 8 MB')
  let worker, task
  async function recognize(image) {
    if (!worker)
      worker = await createWorker('eng+hin', 1, {
        workerPath,
        corePath,
        langPath: window.location.origin + '/ocr',
        cacheMethod: 'none',
      })
    return (await worker.recognize(image)).data.text
  }
  try {
    if (file.type !== 'application/pdf') return await recognize(file)
    const lib = await import('pdfjs-dist')
    lib.GlobalWorkerOptions.workerSrc = pdfWorker
    task = lib.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false })
    const pdf = await task.promise
    if (pdf.numPages > 5) throw Error('Choose a PDF with at most 5 pages')
    const pages = []
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i)
      const text = (await page.getTextContent()).items
        .map((item) => item.str + (item.hasEOL ? '\n' : ' '))
        .join('')
        .trim()
      if (text) {
        pages.push(text)
        continue
      }
      const canvas = document.createElement('canvas')
      const size = page.getViewport({ scale: 1 })
      const viewport = page.getViewport({
        scale: Math.min(2, 2400 / Math.max(size.width, size.height)),
      })
      canvas.width = viewport.width
      canvas.height = viewport.height
      await page.render({ canvas, viewport }).promise
      pages.push(await recognize(canvas))
    }
    return pages.join('\n')
  } finally {
    await worker?.terminate()
    await task?.destroy()
  }
}
