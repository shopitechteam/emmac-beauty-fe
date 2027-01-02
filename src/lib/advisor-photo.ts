/** The longest side sent to the advisor: enough to see skin, small enough for mobile data. */
const longestSide = 1280;

/** Base64 characters allowed for one photo, about 675 KB of JPEG. */
export const MAX_PHOTO_LENGTH = 900_000;

/**
 * Turns a chosen file into a small JPEG data URL. Redrawing it also drops the
 * details phones hide in photos, such as where it was taken.
 */
export async function preparePhoto(file: File) {
  let image: ImageBitmap;
  try {
    image = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("This photo couldn’t be opened. Try a JPG or PNG, or take a new one.");
  }
  const scale = Math.min(1, longestSide / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This photo couldn’t be opened. Try another browser.");
  // See-through areas would turn black in a JPEG.
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  let photo = canvas.toDataURL("image/jpeg", 0.85);
  if (photo.length > MAX_PHOTO_LENGTH) photo = canvas.toDataURL("image/jpeg", 0.6);
  if (!photo.startsWith("data:image/jpeg;base64,") || photo.length > MAX_PHOTO_LENGTH)
    throw new Error("This photo couldn’t be used. Try another one.");
  return photo;
}
