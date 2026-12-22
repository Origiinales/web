import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import { uprightImage } from '../../scripts/lib/upright-image'

const photo = (orientation?: number) => {
  const img = sharp({ create: { width: 40, height: 20, channels: 3, background: '#c4a661' } }).jpeg()
  return (orientation ? img.withMetadata({ orientation }) : img).toBuffer()
}

describe('uprightImage', () => {
  it('applies the EXIF rotation and drops the tag', async () => {
    const out = await uprightImage(await photo(6))
    const meta = await sharp(out!).metadata()
    expect([meta.width, meta.height, meta.orientation]).toEqual([20, 40, undefined])
  })

  it('leaves upright photos and non-images alone', async () => {
    expect(await uprightImage(await photo())).toBeNull()
    expect(await uprightImage(await photo(1))).toBeNull()
    expect(await uprightImage(new TextEncoder().encode('nope'))).toBeNull()
  })
})
