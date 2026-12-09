export function usesMobileCapture(device = navigator) {
  return device.userAgentData?.mobile === true || /Android|iPhone|iPad|iPod/i.test(device.userAgent || '') || (device.platform === 'MacIntel' && device.maxTouchPoints > 1)
}
export function stopCamera(stream) {
  stream?.getTracks().forEach(track => track.stop())
}
export function cameraError(error) {
  if (['NotAllowedError', 'SecurityError'].includes(error?.name)) return 'O acesso à câmera não foi permitido. Você pode escolher um arquivo ou liberar a câmera nas permissões do navegador.'
  if (['NotFoundError', 'DevicesNotFoundError'].includes(error?.name)) return 'Nenhuma câmera foi encontrada. Você pode escolher uma imagem do computador.'
  if (error?.name === 'NotReadableError') return 'Não foi possível usar a câmera. Ela pode estar ocupada por outro aplicativo. Você pode escolher um arquivo.'
  return 'Não foi possível abrir a câmera neste navegador. Você pode escolher um arquivo.'
}
