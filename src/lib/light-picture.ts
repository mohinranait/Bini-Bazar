/**
 * An uploaded picture can be several MB. Cloudinary then sends a lighter copy, never wider than
 * `width`. Addresses of other places, copies that were asked for already, drawings (svg) and
 * moving pictures (gif) stay as they are.
 */
export const lightPicture = (url: string, width: number, format: "f_auto" | "f_webp") =>
  url.replace(
    /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(?=v\d+\/.+\.(?:png|jpe?g|webp|avif)$)/i,
    `$1c_limit,w_${width},${format},q_auto/`
  );
