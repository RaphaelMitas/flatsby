import type { ImageManipulatorContext } from "expo-image-manipulator";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";

import { AVATAR_EDGE, AVATAR_QUALITY } from "@flatsby/validators/avatar";
import {
  RECEIPT_IMAGE_MAX_EDGE,
  RECEIPT_IMAGE_QUALITY,
} from "@flatsby/validators/expenses/receipt-scan";

async function jpegBase64(context: ImageManipulatorContext, quality: number) {
  const image = await context.renderAsync();
  const { base64 } = await image.saveAsync({
    base64: true,
    compress: quality,
    format: SaveFormat.JPEG,
  });
  if (!base64) throw new Error("No image data");
  return base64;
}

export function receiptBase64(uri: string) {
  return jpegBase64(
    ImageManipulator.manipulate(uri, {
      maxWidth: RECEIPT_IMAGE_MAX_EDGE,
      maxHeight: RECEIPT_IMAGE_MAX_EDGE,
    }),
    RECEIPT_IMAGE_QUALITY,
  );
}

export async function avatarBase64(uri: string) {
  const image = await ImageManipulator.manipulate(uri).renderAsync();
  const edge = Math.min(image.width, image.height);
  return jpegBase64(
    ImageManipulator.manipulate(image)
      .crop({
        originX: Math.floor((image.width - edge) / 2),
        originY: Math.floor((image.height - edge) / 2),
        width: edge,
        height: edge,
      })
      .resize({ width: AVATAR_EDGE, height: AVATAR_EDGE }),
    AVATAR_QUALITY,
  );
}
