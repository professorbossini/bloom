const DB_NAME = 'bloom-photos'
const STORE = 'photos'
export const MAX_PHOTO_BYTES = 180 * 1024
export function photoSize(width, height, maxSide = 960) {
  const scale = Math.min(1, maxSide / Math.max(width, height))
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) }
}

// As fotos ficam separadas dos dados textuais para não ocupar a pequena cota do localStorage.
async function photoTransaction(mode, operation, factory = window.indexedDB) {
  const db = await new Promise((resolve, reject) => {
    const request = factory.open(DB_NAME, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE, mode)
      let result
      operation(transaction.objectStore(STORE), value => { result = value })
      transaction.oncomplete = () => resolve(result)
      transaction.onerror = () => reject(transaction.error)
      transaction.onabort = () => reject(transaction.error || new Error('Gravação interrompida.'))
    })
  } finally { db.close() }
}
export function readPhotos(factory) {
  return photoTransaction('readonly', (store, done) => {
    const photos = {}
    const request = store.openCursor()
    request.onsuccess = () => {
      const cursor = request.result
      if (!cursor) { done(photos); return }
      photos[cursor.key] = cursor.value
      cursor.continue()
    }
  }, factory)
}
export function savePhoto(id, photo, factory) {
  return photoTransaction('readwrite', store => photo ? store.put(photo, id) : store.delete(id), factory)
}

export async function compressPhoto(file) {
  if (file.size > 25 * 1024 * 1024) throw new Error('Escolha uma imagem de até 25 MB.')
  if (!/^image\/(jpeg|png|webp|gif|avif|heic|heif)$/i.test(file.type)) throw new Error('Escolha uma foto em um formato de imagem compatível, como JPEG, PNG ou WebP.')
  const url = URL.createObjectURL(file)
  try {
    const image = await new Promise((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = () => reject(new Error('Não foi possível abrir esta foto. Tente uma imagem JPEG ou PNG.'))
      img.src = url
    })
    if (!image.naturalWidth || !image.naturalHeight) throw new Error('Esta imagem não é válida.')
    // Redesenhar a imagem também remove os metadados da foto original.
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Este navegador não conseguiu preparar a foto.')
    for (const side of [960, 720, 480, 320]) {
      const size = photoSize(image.naturalWidth, image.naturalHeight, side)
      canvas.width = size.width
      canvas.height = size.height
      context.fillStyle = '#fff8fa'
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      for (const quality of [0.78, 0.6, 0.45]) {
        const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', quality))
        if (blob && blob.size <= MAX_PHOTO_BYTES) {
          return await new Promise((resolve, reject) => {
            const reader = new FileReader()
            reader.onload = () => resolve(reader.result)
            reader.onerror = () => reject(new Error('Não foi possível preparar a foto.'))
            reader.readAsDataURL(blob)
          })
        }
      }
    }
    throw new Error('Não foi possível reduzir a foto. Escolha outra imagem.')
  } finally { URL.revokeObjectURL(url) }
}
