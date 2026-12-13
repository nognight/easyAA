import CameraAltOutlined from '@mui/icons-material/CameraAltOutlined'
import ImageOutlined from '@mui/icons-material/ImageOutlined'
import ReceiptLongOutlined from '@mui/icons-material/ReceiptLongOutlined'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import LinearProgress from '@mui/material/LinearProgress'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useEffect, useRef, useState } from 'react'
import { useLocale } from '~/hooks/useLocale'
import { useTranslation } from '~/i18n/useTranslation'
import type { Receipt } from '~/lib/receipt'
import { frame, scanReceipt } from '~/lib/scanReceipt'

type Step = 'choose' | 'camera' | 'reading' | 'review'
type Problem = 'cameraError' | 'scanError' | 'empty'

export function ReceiptScanner({
  onApply,
}: {
  onApply: (receipt: Receipt) => void
}) {
  const { t } = useTranslation()
  const { language } = useLocale()
  const [step, setStep] = useState<Step | null>(null)
  const [problem, setProblem] = useState<Problem>()
  const [receipt, setReceipt] = useState<Receipt>({})
  const [ready, setReady] = useState(false)
  const file = useRef<HTMLInputElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const operation = useRef<AbortController | null>(null)
  useEffect(() => () => operation.current?.abort(), [])

  function reset(next: Step | null, error?: Problem) {
    operation.current?.abort()
    setStep(next)
    setReady(false)
    setProblem(error)
    setReceipt({})
  }

  async function openCamera() {
    reset('camera')
    const controller = new AbortController()
    operation.current = controller
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      })
      const stop = () => {
        for (const track of stream.getTracks()) track.stop()
      }
      if (controller.signal.aborted) return stop()
      controller.signal.addEventListener('abort', stop, { once: true })
      if (!video.current) throw new Error('No preview')
      for (const track of stream.getVideoTracks()) {
        track.addEventListener('ended', () => reset('choose', 'cameraError'), {
          signal: controller.signal,
        })
      }
      video.current.srcObject = stream
      const timeout = window.setTimeout(
        () => reset('choose', 'cameraError'),
        10000,
      )
      controller.signal.addEventListener('abort', () => clearTimeout(timeout), {
        once: true,
      })
      await video.current.play()
      clearTimeout(timeout)
      if (!controller.signal.aborted) setReady(true)
    } catch {
      if (!controller.signal.aborted) reset('choose', 'cameraError')
    }
  }

  async function read(source: File | HTMLVideoElement) {
    const controller = new AbortController()
    try {
      const input = source instanceof File ? source : frame(source)
      reset('reading')
      operation.current = controller
      const timeout = window.setTimeout(
        () => reset('choose', 'scanError'),
        90000,
      )
      controller.signal.addEventListener('abort', () => clearTimeout(timeout), {
        once: true,
      })
      const result = await scanReceipt(input, language, controller.signal)
      clearTimeout(timeout)
      if (controller.signal.aborted) return
      if (!result.amount && !result.title && !result.billDate)
        return reset('choose', 'empty')
      setReceipt(result)
      setStep('review')
    } catch {
      if (!controller.signal.aborted) reset('choose', 'scanError')
    }
  }

  return (
    <>
      <Button
        fullWidth
        variant="outlined"
        startIcon={<ReceiptLongOutlined />}
        sx={{ mb: 2 }}
        onClick={() => reset('choose')}
      >
        {t('scan.title')}
      </Button>
      <Dialog
        open={step !== null}
        fullWidth
        maxWidth="xs"
        onClose={() => reset(null)}
        aria-labelledby="scanner-title"
      >
        <DialogTitle id="scanner-title">{t('scan.title')}</DialogTitle>
        <DialogContent>
          <Stack spacing={2}>
            {problem && (
              <Alert severity="warning">{t(`scan.${problem}`)}</Alert>
            )}
            {step === 'choose' && (
              <>
                <Typography variant="body2" color="text.secondary">
                  {t('scan.help')}
                </Typography>
                <input
                  hidden
                  type="file"
                  accept="image/*"
                  ref={file}
                  onChange={(event) => {
                    const photo = event.target.files?.[0]
                    event.target.value = ''
                    if (photo) void read(photo)
                  }}
                />
                <Button
                  variant="contained"
                  startIcon={<ImageOutlined />}
                  onClick={() => file.current?.click()}
                >
                  {t('scan.photo')}
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<CameraAltOutlined />}
                  onClick={openCamera}
                >
                  {t('scan.camera')}
                </Button>
              </>
            )}
            {step === 'camera' && (
              <>
                <video
                  ref={video}
                  muted
                  playsInline
                  aria-label={t('scan.camera')}
                  style={{
                    width: '100%',
                    maxHeight: '55vh',
                    background: '#111',
                  }}
                />
                <Button
                  variant="contained"
                  disabled={!ready}
                  onClick={() => video.current && read(video.current)}
                >
                  {t('scan.capture')}
                </Button>
              </>
            )}
            {step === 'reading' && (
              <>
                <Typography role="status">{t('scan.reading')}</Typography>
                <LinearProgress />
              </>
            )}
            {step === 'review' && (
              <>
                <Typography variant="body2">{t('scan.review')}</Typography>
                {receipt.title && (
                  <Typography sx={{ overflowWrap: 'anywhere' }}>
                    {t('bills.titleLabel')} · {receipt.title}
                  </Typography>
                )}
                {receipt.amount ? (
                  <Typography variant="h6">
                    {t('bills.amount')} · {receipt.amount}
                  </Typography>
                ) : (
                  <Alert severity="info">{t('scan.noTotal')}</Alert>
                )}
                {receipt.billDate && (
                  <Typography>
                    {t('bills.date')} · {receipt.billDate}
                  </Typography>
                )}
                <Button
                  variant="contained"
                  onClick={() => {
                    onApply(receipt)
                    reset(null)
                  }}
                >
                  {t('scan.apply')}
                </Button>
              </>
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          {step === 'review' && (
            <Button onClick={() => reset('choose')}>{t('scan.retry')}</Button>
          )}
          <Button onClick={() => reset(null)}>{t('common.cancel')}</Button>
        </DialogActions>
      </Dialog>
    </>
  )
}
