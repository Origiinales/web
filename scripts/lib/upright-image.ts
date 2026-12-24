import sharp from 'sharp'

export async function uprightImage(data: ArrayBuffer | Uint8Array): Promise<Buffer | null> {
  try {
    const { orientation } = await sharp(data).metadata()
    if (!orientation || orientation === 1) return null
    return await sharp(data).rotate().jpeg({ quality: 90 }).toBuffer()
  } catch {
    return null
  }
}
