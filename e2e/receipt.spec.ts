import { expect, test } from './fixtures'
import { goto, paths } from './helpers'

function receiptCanvas() {
  const canvas = document.createElement('canvas')
  canvas.width = 820
  canvas.height = 380
  const ctx = canvas.getContext('2d')
  if (!ctx) throw Error('Canvas unavailable')
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, 820, 380)
  ctx.fillStyle = 'black'
  ctx.font = 'bold 48px Arial'
  ctx.fillText('OAK CAFE', 50, 90)
  ctx.fillText('2026-04-15', 50, 180)
  ctx.fillText('TOTAL  $42.50', 50, 290)
  return canvas
}

for (const source of ['photo', 'camera']) {
  test(`reads expense details from a ${source} for review`, async ({
    page,
  }) => {
    await goto(page, paths.bills)
    await page.getByLabel('Title').fill('Original')
    await page.getByRole('button', { name: 'Scan receipt' }).click()
    const canvas = await page.evaluateHandle(receiptCanvas)
    if (source === 'photo') {
      const image = await canvas.evaluate((c) => c.toDataURL().split(',')[1])
      await page.locator('input[type=file]').setInputFiles({
        name: 'receipt.png',
        mimeType: 'image/png',
        buffer: Buffer.from(image, 'base64'),
      })
    } else {
      await canvas.evaluate((c) => {
        navigator.mediaDevices.getUserMedia = async () => {
          const stream = c.captureStream(10)
          // A static canvas produces no new frames after capture starts.
          const timer = window.setInterval(() => {
            c.getContext('2d')?.fillRect(0, 0, 1, 1)
          }, 80)
          const track = stream.getVideoTracks()[0]
          const stop = track.stop.bind(track)
          track.stop = () => {
            clearInterval(timer)
            stop()
            document.body.dataset.cameraState = track.readyState
          }
          return stream
        }
      })
      await page.getByRole('button', { name: 'Use camera' }).click()
      await page.getByRole('button', { name: 'Capture receipt' }).click()
      await expect(page.locator('body')).toHaveAttribute(
        'data-camera-state',
        'ended',
      )
    }
    await expect(page.getByRole('dialog')).toContainText('42.50', {
      timeout: 20000,
    })
    await expect(page.getByLabel('Title')).toHaveValue('Original')
    await page.getByRole('button', { name: 'Use details' }).click()
    await expect(page.getByLabel('Title')).toHaveValue('OAK CAFE')
    await expect(page.getByLabel('Amount')).toHaveValue('42.50')
    await expect(page.getByLabel('Date', { exact: true })).toHaveValue(
      '2026-04-15',
    )
    await page.getByRole('button', { name: 'Add expense' }).click()
    await expect(page.getByText('Added “OAK CAFE”.')).toBeVisible()
  })
}

test('camera denial allows switching to photo upload', async ({ page }) => {
  await goto(page, paths.bills)
  await page.evaluate(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException('Denied', 'NotAllowedError')
    }
  })
  await page.getByRole('button', { name: 'Scan receipt' }).click()
  await page.getByRole('button', { name: 'Use camera' }).click()
  await expect(page.getByRole('alert')).toContainText('Camera unavailable')
  await expect(page.getByRole('button', { name: 'Choose photo' })).toBeVisible()
})
