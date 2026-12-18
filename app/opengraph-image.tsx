import { renderSocialImage, socialImageAlt, socialImageSize } from "@/lib/seo-image"

export const alt = socialImageAlt
export const size = socialImageSize
export const contentType = "image/png"

export default function OpenGraphImage() {
  return renderSocialImage()
}