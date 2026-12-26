const SIZE = 1000;
const LIMIT = 1_400_000;

const encode = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

/** Turns any photo from a phone into a square picture small enough to send. Throws when the file is not a picture. */
export async function squarePhoto(file: File): Promise<Blob> {
  const source = await createImageBitmap(file);
  const side = Math.min(source.width, source.height);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = Math.min(side, SIZE);
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  const paint = () => ctx.drawImage(source, (source.width - side) / 2, (source.height - side) / 2, side, side, 0, 0, canvas.width, canvas.height);
  paint();
  const webp = await encode(canvas, 'image/webp', 0.84);
  if (webp?.type === 'image/webp' && webp.size < LIMIT) return webp;
  // Safari cannot write WebP. JPEG has no transparency, so the picture gets a white background.
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  paint();
  const jpeg = await encode(canvas, 'image/jpeg', 0.86);
  if (!jpeg) throw new Error('encode');
  return jpeg;
}
