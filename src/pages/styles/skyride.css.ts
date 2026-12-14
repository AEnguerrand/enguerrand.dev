import { skyrideMotion } from "../../lib/skyride";

export const prerender = true;

export function GET() {
  return new Response(skyrideMotion(), { headers: { "Content-Type": "text/css; charset=utf-8" } });
}
