import {
  createPhotoUploadSession,
  confirmPhotoUploaded,
  uploadPhotoWeb,
  uploadPhotoOriginalBase64
} from './api'
import { blobToBase64 } from './imageProcessing'

const RETRY_STEPS = [10000, 30000, 60000, 120000]

export async function uploadOriginalResumable(item, uploaderId, onProgress) {
  const session = await createPhotoUploadSession({
    projectId: item.projectId,
    clientId: item.clientId,
    uploaderId,
    filename: item.originalFile.name,
    mimeType: item.originalFile.type || 'image/jpeg'
  })

  if (session.uploadMethod === 'base64_fallback') {
    const base64 = await blobToBase64(item.originalFile)
    return uploadPhotoOriginalBase64({
      projectId: item.projectId,
      clientId: item.clientId,
      uploaderId,
      base64,
      filename: item.originalFile.name,
      mimeType: item.originalFile.type || 'image/jpeg'
    })
  }

  const file = item.originalFile
  const res = await fetch(session.uploadUrl, {
    method: 'PUT',
    headers: {
      'Content-Type': file.type || 'image/jpeg',
      'Content-Length': String(file.size)
    },
    body: file
  })
  if (!res.ok) {
    const base64 = await blobToBase64(item.originalFile)
    return uploadPhotoOriginalBase64({
      projectId: item.projectId,
      clientId: item.clientId,
      uploaderId,
      base64,
      filename: item.originalFile.name,
      mimeType: item.originalFile.type || 'image/jpeg'
    })
  }
  const text = await res.text()
  let fileId = ''
  try {
    const json = JSON.parse(text)
    fileId = json.id
  } catch {
    throw new Error('Drive nevrátil ID súboru.')
  }
  if (onProgress) onProgress(0.5)
  return confirmPhotoUploaded({
    projectId: item.projectId,
    clientId: item.clientId,
    uploaderId,
    originalFileId: fileId
  })
}

export async function uploadWebVersion(item, uploaderId, onProgress) {
  const base64 = await blobToBase64(item.webBlob)
  const result = await uploadPhotoWeb({
    projectId: item.projectId,
    clientId: item.clientId,
    uploaderId,
    base64,
    filename: item.webFilename
  })
  if (onProgress) onProgress(1)
  return result
}

export async function uploadPhotoItem(item, uploaderId, onProgress) {
  await uploadOriginalResumable(item, uploaderId, (p) => onProgress && onProgress(p * 0.7))
  await uploadWebVersion(item, uploaderId, (p) => onProgress && onProgress(0.7 + p * 0.3))
  return { success: true }
}

export function getRetryDelay(attempt) {
  return RETRY_STEPS[Math.min(attempt, RETRY_STEPS.length - 1)]
}
