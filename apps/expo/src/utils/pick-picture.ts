import type { ImagePickerOptions } from "expo-image-picker";
import * as ImagePicker from "expo-image-picker";

export type PictureSource = "camera" | "library";

const PICKER_OPTIONS: ImagePickerOptions = { mediaTypes: ["images"] };
const SQUARE_PICKER_OPTIONS: ImagePickerOptions = {
  ...PICKER_OPTIONS,
  allowsEditing: true,
  aspect: [1, 1],
};

export async function pickPicture(
  source: PictureSource,
  { square = false }: { square?: boolean } = {},
) {
  if (source === "camera") {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) return "denied";
  }
  const options = square ? SQUARE_PICKER_OPTIONS : PICKER_OPTIONS;
  const result =
    source === "camera"
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
  return result.canceled ? undefined : result.assets[0];
}
