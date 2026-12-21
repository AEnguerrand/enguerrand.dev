import { skyrideMotion } from "../../lib/skyride";
import { inletFlight } from "../../lib/inlet-motion";

export const prerender = true;

export function GET() {
  return new Response(skyrideMotion() + inletFlight.css, { headers: { "Content-Type": "text/css; charset=utf-8" } });
}
