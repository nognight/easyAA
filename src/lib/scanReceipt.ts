import type { Language } from '~/i18n/types'
import { parseReceipt } from './receipt'

const models = { en: 'eng', ja: 'jpn', zh: 'chi_sim' }

export function frame(source: HTMLVideoElement | ImageBitmap) {
  const width = 'videoWidth' in source ? source.videoWidth : source.width
  const height = 'videoHeight' in source ? source.videoHeight : source.height
  if (!width || !height) throw new Error('Empty image')
  const scale = Math.min(2400 / Math.max(width, height), 2)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width * scale)
  canvas.height = Math.round(height * scale)
  const context = canvas.getContext('2d', { alpha: false })
  if (!context) throw new Error('Canvas unavailable')
  context.fillStyle = 'white'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(source, 0, 0, canvas.width, canvas.height)
  return canvas
}

export async function scanReceipt(
  source: File | HTMLCanvasElement,
  language: Language,
  signal: AbortSignal,
) {
  let image: HTMLCanvasElement
  if (source instanceof File) {
    const bitmap = await createImageBitmap(source)
    try {
      image = frame(bitmap)
    } finally {
      bitmap.close()
    }
  } else image = source

  const { createWorker, OEM } = await import('tesseract.js')
  signal.throwIfAborted()
  const assets = new URL(
    `${import.meta.env.BASE_URL}ocr`,
    window.location.origin,
  ).href
  const worker = await new Promise<import('tesseract.js').Worker>(
    (resolve, reject) => {
      createWorker(models[language], OEM.LSTM_ONLY, {
        workerPath: `${assets}/worker.min.js`,
        workerBlobURL: false,
        corePath: assets,
        langPath: assets,
        errorHandler: reject,
      }).then(resolve, reject)
    },
  )
  const stop = () => void worker.terminate()
  signal.addEventListener('abort', stop, { once: true })
  try {
    signal.throwIfAborted()
    const { data } = await worker.recognize(image)
    return parseReceipt(data.text)
  } finally {
    signal.removeEventListener('abort', stop)
    stop()
  }
}
