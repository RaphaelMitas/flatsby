export const base64Of = (dataUrl: string) =>
  dataUrl.slice(dataUrl.indexOf(",") + 1);

export async function jpegBase64(
  file: File,
  maxEdge: number,
  quality: number,
  { square = false }: { square?: boolean } = {},
) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = square ? maxEdge : Math.round(bitmap.width * scale);
  canvas.height = square ? maxEdge : Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No canvas");
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  if (square) {
    const side = Math.min(bitmap.width, bitmap.height);
    context.drawImage(
      bitmap,
      (bitmap.width - side) / 2,
      (bitmap.height - side) / 2,
      side,
      side,
      0,
      0,
      maxEdge,
      maxEdge,
    );
  } else {
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  }
  bitmap.close();
  return base64Of(canvas.toDataURL("image/jpeg", quality));
}
