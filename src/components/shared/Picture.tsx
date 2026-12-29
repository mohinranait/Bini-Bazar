import type { ComponentProps } from "react";
import NextImage from "next/image";
import { lightPicture } from "@/lib/light-picture";

/**
 * `next/image` for uploaded pictures. The server fetches a picture before it resizes it, and
 * gives up after 7 seconds (fixed in Next.js): the visitor then sees no picture. An original of
 * 3 MB can take longer than that, so it fetches a light copy of about a tenth instead.
 */
export default function Image({ src, ...props }: ComponentProps<typeof NextImage>) {
  return <NextImage src={typeof src === "string" ? lightPicture(src, 1920, "f_webp") : src} {...props} />;
}
