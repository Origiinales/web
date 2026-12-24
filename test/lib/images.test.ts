import { describe, expect, it } from 'vitest'
import { checkImageUpload } from '../../server/lib/images'
import { imageUrl } from '../../shared/utils/images'

describe('checkImageUpload', () => {
  it('accepts jpeg and webp', () => {
    expect(checkImageUpload({ type: 'image/jpeg', size: 2_000_000 })).toBeNull()
    expect(checkImageUpload({ type: 'image/webp', size: 1 })).toBeNull()
  })
  it('rejects other types', () => {
    expect(checkImageUpload({ type: 'application/pdf', size: 1 })).toBe('Solo se admiten fotos JPG, PNG o WebP.')
  })
  it('rejects files over 10 MB', () => {
    expect(checkImageUpload({ type: 'image/png', size: 10 * 1024 * 1024 + 1 })).toBe('La foto no puede pasar de 10 MB.')
  })
})

describe('imageUrl', () => {
  it('goes through the Image CDN', () => {
    expect(imageUrl('3/abc', 600)).toBe('/.netlify/images?url=%2Fimg%2F3%2Fabc&w=600')
    expect(imageUrl('3/abc')).toBe('/.netlify/images?url=%2Fimg%2F3%2Fabc')
  })
})
