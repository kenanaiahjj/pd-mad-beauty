/** Longest side of a saved picture. Enough for the largest place one is shown. */
const SIDE = 540;

/** Turns a chosen file into a small square picture, cropped to its middle. With a server, this becomes the upload and returns the file's address. */
export async function readPicture(file: File): Promise<`data:${string}`> {
  const image = await createImageBitmap(file);
  const from = Math.min(image.width, image.height);
  const to = Math.min(from, SIDE);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = to;
  const draw = canvas.getContext("2d")!;
  // Clear parts of a picture would turn black
  draw.fillStyle = "#fff";
  draw.fillRect(0, 0, to, to);
  draw.drawImage(image, (image.width - from) / 2, (image.height - from) / 2, from, from, 0, 0, to, to);
  image.close();
  return canvas.toDataURL("image/jpeg", 0.82) as `data:${string}`;
}
