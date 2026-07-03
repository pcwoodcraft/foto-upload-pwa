const KEYS = {
  UPLOADER: 'BOUND_UPLOADER',
  DEVICE_ID: 'DEVICE_ID',
  QUEUE: 'UPLOAD_QUEUE'
}

export function getDeviceId() {
  let id = localStorage.getItem(KEYS.DEVICE_ID)
  if (!id) {
    id = crypto.randomUUID()
    localStorage.setItem(KEYS.DEVICE_ID, id)
  }
  return id
}

export function getUploader() {
  try {
    return JSON.parse(localStorage.getItem(KEYS.UPLOADER) || 'null')
  } catch {
    return null
  }
}

export function setUploader(uploader) {
  localStorage.setItem(KEYS.UPLOADER, JSON.stringify(uploader))
}

export function clearAll() {
  localStorage.removeItem(KEYS.UPLOADER)
  localStorage.removeItem(KEYS.QUEUE)
}

export function getQueue() {
  try {
    return JSON.parse(localStorage.getItem(KEYS.QUEUE) || '[]')
  } catch {
    return []
  }
}

export function saveQueue(queue) {
  localStorage.setItem(KEYS.QUEUE, JSON.stringify(queue))
}

export function enqueueItem(item) {
  const queue = getQueue()
  queue.push({ ...item, _queuedAt: Date.now() })
  saveQueue(queue)
}
