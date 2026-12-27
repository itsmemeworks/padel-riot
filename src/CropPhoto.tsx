import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { ImagePlus, Minus, Plus } from 'lucide-react'
import { tr, problemText } from './language'
import { centred, cropPhoto, fit, openPicture, paintCrop, type Crop } from './thumbnail'
import { NightSheet } from './NightSheet'
import './crop-photo.css'

export function CropPhoto({
  heading,
  close,
  apply,
  children,
  busy = false,
  saveError,
  clearError,
}: {
  heading: string
  close: () => void
  apply: (photo: string) => void
  children?: ReactNode
  busy?: boolean
  saveError?: string
  clearError?: () => void
}) {
  const [img, setImg] = useState<ImageBitmap>()
  const [error, fail] = useState('')
  const [opening, setOpening] = useState(false)
  const [crop, frame] = useState(centred)
  const canvas = useRef<HTMLCanvasElement>(null)
  const source = useRef<HTMLInputElement>(null)
  const start = useRef<{ id: number; px: number; py: number; box: Crop } | undefined>(undefined)
  const generation = useRef(0)
  const hint = useId()
  const alert = useRef<HTMLParagraphElement>(null)
  const message = error || saveError
  useLayoutEffect(() => {
    if (message) {
      alert.current?.focus({ preventScroll: true })
      alert.current?.scrollIntoView({ block: 'nearest' })
    }
  }, [message])
  const waiting = opening || busy
  useEffect(
    () => () => {
      generation.current++
    },
    [],
  )
  useEffect(
    () => () => {
      img?.close()
    },
    [img],
  )
  useLayoutEffect(() => {
    if (!img || !canvas.current) return
    try {
      paintCrop(canvas.current, img, crop)
    } catch (e) {
      fail(problemText((e as Error).message))
    }
  }, [img, crop])
  useLayoutEffect(() => {
    if (img) canvas.current?.focus()
  }, [img])
  async function pick(file: File) {
    const request = ++generation.current
    fail('')
    clearError?.()
    setOpening(true)
    try {
      const bitmap = await openPicture(file)
      if (request !== generation.current) {
        bitmap.close()
        return
      }
      frame(centred)
      setImg(bitmap)
    } catch (e) {
      if (request === generation.current) fail(problemText((e as Error).message))
    } finally {
      if (request === generation.current) setOpening(false)
    }
  }
  function adjust(change: Partial<Crop>) {
    if (img && !waiting) frame(fit(img, { ...crop, ...change }))
  }
  function done() {
    if (!img || waiting) return
    try {
      fail('')
      apply(cropPhoto(img, crop))
    } catch (e) {
      fail(problemText((e as Error).message))
    }
  }
  const side = img ? Math.min(img.width, img.height) / crop.zoom : 0
  return (
    <NightSheet
      title={img ? tr('Line it up') : heading}
      kind="picture-edit"
      close={close}
      foot={
        img && (
          <>
            <button className="btn primary" onClick={done} disabled={waiting}>
              {tr('Use this photo')}
            </button>
            <button className="btn soft" onClick={() => source.current?.click()} disabled={waiting}>
              {tr('Choose another')}
            </button>
          </>
        )
      }
    >
      <div className="photo-choice">
        <input
          hidden
          ref={source}
          type="file"
          accept="image/jpeg,image/webp,image/png"
          aria-label={tr('Choose a file')}
          disabled={waiting}
          onChange={(e) => {
            const f = e.currentTarget.files?.[0]
            e.target.value = ''
            if (f) void pick(f)
          }}
        />
        {message && (
          <p role="alert" className="picture-error" tabIndex={-1} ref={alert}>
            {message}
          </p>
        )}
        {opening && <p role="status">{tr('Opening…')}</p>}
        {img ? (
          <div className="photo-crop">
            <div className="crop-stage">
              <canvas
                ref={canvas}
                width={540}
                height={540}
                tabIndex={0}
                aria-label={tr('Your new photo')}
                aria-describedby={hint}
                onPointerDown={(e) => {
                  if (waiting || !e.isPrimary) return
                  start.current = { id: e.pointerId, px: e.clientX, py: e.clientY, box: crop }
                  e.currentTarget.setPointerCapture(e.pointerId)
                }}
                onPointerMove={(e) => {
                  const p = start.current
                  if (!p || e.pointerId !== p.id || !e.currentTarget.hasPointerCapture(e.pointerId))
                    return
                  const scale = side / e.currentTarget.getBoundingClientRect().width
                  adjust({
                    x: p.box.x - (e.clientX - p.px) * scale,
                    y: p.box.y - (e.clientY - p.py) * scale,
                  })
                }}
                onLostPointerCapture={() => {
                  start.current = undefined
                }}
                onKeyDown={(e) => {
                  if (e.altKey || e.ctrlKey || e.metaKey) return
                  const step = side * (e.shiftKey ? 0.1 : 0.02)
                  switch (e.key) {
                    case '+':
                    case '=':
                      adjust({ zoom: crop.zoom + 0.2 })
                      break
                    case '-':
                      adjust({ zoom: crop.zoom - 0.2 })
                      break
                    case 'ArrowUp':
                      adjust({ y: crop.y + step })
                      break
                    case 'ArrowDown':
                      adjust({ y: crop.y - step })
                      break
                    case 'ArrowRight':
                      adjust({ x: crop.x - step })
                      break
                    case 'ArrowLeft':
                      adjust({ x: crop.x + step })
                      break
                    default:
                      return
                  }
                  e.preventDefault()
                }}
              />
            </div>
            <div className="crop-controls">
              <button
                className="icon-btn"
                type="button"
                disabled={waiting || crop.zoom <= 1}
                aria-label={tr('Zoom out')}
                onClick={() => adjust({ zoom: crop.zoom - 0.2 })}
              >
                <Minus />
              </button>
              <input
                type="range"
                aria-label={tr('Zoom')}
                min={1}
                max={4}
                step={0.01}
                value={crop.zoom}
                disabled={waiting}
                onChange={(e) => adjust({ zoom: e.target.valueAsNumber })}
              />
              <button
                className="icon-btn"
                type="button"
                disabled={waiting || crop.zoom >= 4}
                aria-label={tr('Zoom in')}
                onClick={() => adjust({ zoom: crop.zoom + 0.2 })}
              >
                <Plus />
              </button>
            </div>
            <p id={hint}>{tr('Drag or use the arrow keys to move. Use + and − to zoom.')}</p>
          </div>
        ) : (
          <>
            {children}
            <button
              type="button"
              className="pick-photo"
              onClick={() => source.current?.click()}
              disabled={waiting}
            >
              <ImagePlus aria-hidden="true" />
              <span>
                <b>{tr('Choose a file')}</b>
                <small>{tr('You pick one. The app doesn’t see the rest.')}</small>
              </span>
            </button>
          </>
        )}
      </div>
    </NightSheet>
  )
}
