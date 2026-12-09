import test from 'node:test'
import assert from 'node:assert/strict'
import { usesMobileCapture, stopCamera, cameraError } from '../src/camera.js'

test('celulares preservam seletor nativo e computadores usam webcam', () => {
  for (const device of [{ userAgent: 'iPhone' }, { userAgent: 'Android' }, { userAgent: 'Mozilla', platform: 'MacIntel', maxTouchPoints: 5 }]) assert.equal(usesMobileCapture(device), true)
  assert.equal(usesMobileCapture({ userAgent: 'Macintosh', platform: 'MacIntel', maxTouchPoints: 0 }), false)
  assert.equal(usesMobileCapture({ userAgent: 'Windows NT', maxTouchPoints: 10 }), false)
})
test('fechar encerra todas as trilhas da câmera', () => {
  let stops = 0
  stopCamera({ getTracks: () => [{ stop: () => stops++ }, { stop: () => stops++ }] })
  assert.equal(stops, 2)
  stopCamera(null)
})
test('permissão negada, câmera ausente e câmera ocupada têm alternativa de arquivo', () => {
  for (const name of ['NotAllowedError', 'NotFoundError', 'NotReadableError', 'SecurityError', 'Unknown']) assert.match(cameraError({ name }), /arquivo|imagem do computador/)
})
