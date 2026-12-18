interface Frame {
  source: { x: number; y: number; width: number; height: number };
  width: number;
  height: number;
}

export const base64Of = (dataUrl: string) =>
  dataUrl.slice(dataUrl.indexOf(",") + 1);

async function jpegBase64(
  file: File,
  quality: number,
  frame: (width: number, height: number) => Frame,
) {
  const bitmap = await createImageBitmap(file);
  const { source, width, height } = frame(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No canvas");
  context.fillStyle = "#fff";
  context.fillRect(0, 0, width, height);
  context.drawImage(
    bitmap,
    source.x,
    source.y,
    source.width,
    source.height,
    0,
    0,
    width,
    height,
  );
  bitmap.close();
  return base64Of(canvas.toDataURL("image/jpeg", quality));
}

export const shrunkJpegBase64 = (
  file: File,
  maxEdge: number,
  quality: number,
) =>
  jpegBase64(file, quality, (width, height) => {
    const scale = Math.min(1, maxEdge / Math.max(width, height));
    return {
      source: { x: 0, y: 0, width, height },
      width: Math.round(width * scale),
      height: Math.round(height * scale),
    };
  });

export const squareJpegBase64 = (file: File, edge: number, quality: number) =>
  jpegBase64(file, quality, (width, height) => {
    const side = Math.min(width, height);
    return {
      source: {
        x: (width - side) / 2,
        y: (height - side) / 2,
        width: side,
        height: side,
      },
      width: edge,
      height: edge,
    };
  });
