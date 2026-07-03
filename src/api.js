const GAS_URL = import.meta.env.VITE_GAS_URL ||
  'https://script.google.com/macros/s/AKfycbwFywNA8kfT1JrhdANJslyNe6w8cenYgXmoQJfR6FUiC94tpQqtZoiB-PPycWYSOZg-VQ/exec'

const UPLOAD_KEY = import.meta.env.VITE_UPLOAD_KEY || ''

const TIMEOUT_MS = 60000

function withTimeout(promise) {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Server neodpovedá — skús znova.')), TIMEOUT_MS)
    )
  ])
}

export async function callUpload(action, payload = {}) {
  if (!UPLOAD_KEY) throw new Error('Chýba upload kľúč v buildi (VITE_UPLOAD_KEY).')
  const res = await withTimeout(
    fetch(GAS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify({ uploadKey: UPLOAD_KEY, action, payload })
    })
  )
  if (!res.ok) throw new Error(`Chyba spojenia (${res.status})`)
  const json = await res.json()
  if (json.ok === false) throw new Error(json.message ?? json.error ?? 'Chyba servera')
  return json.data ?? json
}

export function verifyUploaderCode(code, deviceId) {
  return callUpload('verifyUploaderCode', { code, deviceId })
}

export function getActiveProjects(uploaderId) {
  return callUpload('getActiveProjectsForUpload', { uploaderId })
}

export function createPhotoUploadSession(data) {
  return callUpload('createPhotoUploadSession', data)
}

export function confirmPhotoUploaded(data) {
  return callUpload('confirmPhotoUploaded', data)
}

export function uploadPhotoWeb(data) {
  return callUpload('uploadPhotoWeb', data)
}

export function uploadPhotoOriginalBase64(data) {
  return callUpload('uploadPhotoOriginalBase64', data)
}

export function prepareSocialPost(data) {
  return callUpload('prepareSocialPost', data)
}
