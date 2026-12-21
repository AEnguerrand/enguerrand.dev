import sharp from "sharp";
import cirrus from "@/assets/summer/cirrus.svg?raw";

export const prerender = true;

// Rasterize only this checked-in drawing. The browser can move the painted
// clouds without reapplying the grain and displacement filters on every frame.
export async function GET() {
  const bytes = await sharp(Buffer.from(cirrus)).resize(816).webp({ quality: 80, alphaQuality: 78 }).toBuffer();
  return new Response(new Uint8Array(bytes), { headers: { "Content-Type": "image/webp" } });
}
