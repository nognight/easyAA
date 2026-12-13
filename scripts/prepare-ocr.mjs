import { copyFileSync, mkdirSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

// Keep worker scripts and language models on the app's own origin.
const output = 'public/ocr'
mkdirSync(output, { recursive: true })
function copy(pkg, file) {
  const root = dirname(
    fileURLToPath(import.meta.resolve(`${pkg}/package.json`)),
  )
  copyFileSync(join(root, file), join(output, basename(file)))
}
copy('tesseract.js', 'dist/worker.min.js')
for (const variant of ['', '-simd', '-relaxedsimd']) {
  copy('tesseract.js-core', `tesseract-core${variant}-lstm.wasm.js`)
}
for (const lang of ['eng', 'chi_sim', 'jpn']) {
  copy(`@tesseract.js-data/${lang}`, `4.0.0_best_int/${lang}.traineddata.gz`)
}
