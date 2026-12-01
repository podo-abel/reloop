// Phone photos are often 4 to 8 MB. We make them smaller before uploading,
// so they upload fast on mobile data and stay under Laravel's 2 MB limit.
// Re-drawing the photo also removes hidden details like the GPS location.
const longestSide = 1600

export async function shrinkPhoto(file: File): Promise<File> {
  const image = await createImageBitmap(file)

  const scale = Math.min(1, longestSide / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(image.width * scale)
  canvas.height = Math.round(image.height * scale)
  canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height)
  image.close()

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82))
  if (!blob) {
    throw new Error('Could not read this photo.')
  }

  const name = file.name.replace(/\.[^.]+$/, '') + '.jpg'
  return new File([blob], name, { type: 'image/jpeg' })
}
