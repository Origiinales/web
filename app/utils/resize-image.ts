import { fitWithin } from '../../shared/utils/images'

const MAX_SIDE = 2000
const PNG_LIMIT = 5 * 1024 * 1024

function toBlob(canvas: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob | null>(resolve => canvas.toBlob(resolve, type, quality))
}

export async function resizeImage(file: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file)
    const { width, height } = fitWithin(bitmap.width, bitmap.height, MAX_SIDE)
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, width, height)
    bitmap.close()
    if (file.type === 'image/png') {
      const png = await toBlob(canvas, 'image/png')
      if (png && png.size < PNG_LIMIT) return new File([png], file.name, { type: 'image/png' })
    }
    const jpeg = await toBlob(canvas, 'image/jpeg', 0.85)
    if (!jpeg) return file
    return new File([jpeg], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' })
  } catch {
    return file
  }
}
