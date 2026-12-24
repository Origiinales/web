import { expect, it } from 'vitest'
import { resizeImage } from '../../app/utils/resize-image'

it('gives no file when the photo cannot be processed, so its EXIF data is never uploaded', async () => {
  expect(await resizeImage(new File(['x'], 'foto.heic', { type: 'image/heic' }))).toBeNull()
})
