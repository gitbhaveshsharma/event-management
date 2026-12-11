import { Readable } from "node:stream";
import cloudinary from "../config/cloudinary.js";
import { ApiError } from "../utils/ApiError.js";
export function uploadImage(file) {
  if (!file) return Promise.resolve(null);
  if (!/^image\/(jpeg|png|webp|gif)$/.test(file.mimetype))
    throw new ApiError(
      400,
      "INVALID_FILE",
      "Only JPEG, PNG, WebP, and GIF images are allowed",
    );
  if (!process.env.CLOUDINARY_CLOUD_NAME)
    throw new ApiError(
      503,
      "UPLOAD_UNAVAILABLE",
      "Image uploads are not configured",
    );
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: "event-platform" },
      (error, result) => (error ? reject(error) : resolve(result.secure_url)),
    );
    Readable.from(file.buffer).pipe(stream);
  });
}
