const MAX_EDGE = 1920
const JPEG_QUALITY = 0.82

function loadImageFromFile(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = reject
    img.src = url
  })
}

function loadLogo() {
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = `${import.meta.env.BASE_URL}logo-watermark.png`
  })
}

function drawWebVersion(img, logo) {
  const w = img.naturalWidth
  const h = img.naturalHeight
  const scale = Math.min(1, MAX_EDGE / Math.max(w, h))
  const cw = Math.round(w * scale)
  const ch = Math.round(h * scale)
  const canvas = document.createElement('canvas')
  canvas.width = cw
  canvas.height = ch
  const ctx = canvas.getContext('2d')
  ctx.drawImage(img, 0, 0, cw, ch)
  if (logo) {
    const pad = Math.max(8, Math.round(cw * 0.02))
    const lw = Math.round(cw * 0.18)
    const lh = Math.round((logo.naturalHeight / logo.naturalWidth) * lw)
    ctx.globalAlpha = 0.75
    ctx.drawImage(logo, cw - lw - pad, ch - lh - pad, lw, lh)
    ctx.globalAlpha = 1
  }
  return canvas
}

export async function processPhotoFile(file) {
  const [img, logo] = await Promise.all([loadImageFromFile(file), loadLogo()])
  const canvas = drawWebVersion(img, logo)
  const webBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY))
  return {
    originalFile: file,
    webBlob,
    webFilename: (file.name || 'photo.jpg').replace(/\.[^.]+$/, '') + '-web.jpg'
  }
}

export function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
}
