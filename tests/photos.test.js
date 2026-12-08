import test from 'node:test'
import assert from 'node:assert/strict'
import { IDBFactory } from 'fake-indexeddb'
import { photoSize, readPhotos, savePhoto, compressPhoto, MAX_PHOTO_BYTES } from '../src/photos.js'

test('reduz dimensões preservando proporção e sem ampliar imagens pequenas', () => {
  assert.deepEqual(photoSize(4000, 3000), { width: 960, height: 720 })
  assert.deepEqual(photoSize(3000, 4000), { width: 720, height: 960 })
  assert.deepEqual(photoSize(320, 240), { width: 320, height: 240 })
})
test('fotos persistem entre conexões; trocar e remover não altera outras fotos', async () => {
  const factory = new IDBFactory()
  assert.deepEqual(await readPhotos(factory), {})
  await savePhoto('antigo', 'data:image/jpeg;base64,primeira', factory)
  await savePhoto('outro', 'data:image/jpeg;base64,outra', factory)
  assert.equal((await readPhotos(factory)).antigo, 'data:image/jpeg;base64,primeira')
  await savePhoto('antigo', 'data:image/jpeg;base64,trocada', factory)
  assert.equal((await readPhotos(factory)).antigo, 'data:image/jpeg;base64,trocada')
  await savePhoto('antigo', null, factory)
  assert.deepEqual(await readPhotos(factory), { outro: 'data:image/jpeg;base64,outra' })
})
test('arquivos inválidos ou muito grandes são recusados antes da leitura', async () => {
  await assert.rejects(compressPhoto({ type: 'text/plain', size: 10 }), /imagem/)
  await assert.rejects(compressPhoto({ type: 'image/jpeg', size: 26 * 1024 * 1024 }), /25 MB/)
})
test('compressão redesenha, reduz tamanho e libera URL temporária', async () => {
  const originals = { Image: globalThis.Image, FileReader: globalThis.FileReader, document: globalThis.document }
  const create = URL.createObjectURL, revoke = URL.revokeObjectURL
  let released = false, draws = 0, attempts = 0
  const canvas = { width: 0, height: 0, getContext: () => ({ fillRect() {}, drawImage() { draws++ } }), toBlob: (callback, type) => {
    assert.equal(type, 'image/jpeg')
    callback(new Blob(['x'.repeat(++attempts === 1 ? MAX_PHOTO_BYTES + 1 : 100)], { type }))
  } }
  try {
    URL.createObjectURL = () => 'blob:test'
    URL.revokeObjectURL = value => { assert.equal(value, 'blob:test'); released = true }
    globalThis.Image = class { naturalWidth = 4000; naturalHeight = 3000; set src(value) { queueMicrotask(() => this.onload()) } }
    globalThis.FileReader = class { readAsDataURL(blob) { assert.ok(blob.size <= MAX_PHOTO_BYTES); this.result = 'data:image/jpeg;base64,reduzida'; this.onload() } }
    globalThis.document = { createElement: () => canvas }
    assert.equal(await compressPhoto({ size: 1000, type: 'image/jpeg' }), 'data:image/jpeg;base64,reduzida')
    assert.equal(canvas.width, 960)
    assert.equal(canvas.height, 720)
    assert.equal(attempts, 2)
    assert.ok(draws > 0)
    assert.ok(released)
  } finally {
    Object.assign(globalThis, originals)
    URL.createObjectURL = create
    URL.revokeObjectURL = revoke
  }
})
