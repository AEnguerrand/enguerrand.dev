import type { APIRoute, GetStaticPaths } from 'astro';
import { harbourMotion } from '../../../lib/harbour-motion';
import { flightViews, groundProjection } from '../../../lib/floatplane-view';
import { paintFlight } from '../../../lib/draw-floatplane';
import { inletFlight } from '../../../lib/inlet-motion';

export const prerender = true;
export const getStaticPaths: GetStaticPaths = () => ['harbour-blue', 'harbour-red', 'inlet-red'].map(view=>({params:{view}}));

export const GET: APIRoute = async ({params}) => {
  const scene = params.view === 'inlet-red' ? 'inlet' : 'harbour';
  const red = params.view !== 'harbour-blue';
  const { poses } = scene === 'inlet' ? inletFlight
    : flightViews(scene, harbourMotion(red ? 1 : 0, groundProjection(scene)).headings);
  const bytes = await paintFlight(scene, poses, scene === 'inlet' ? '#bd4234' : red ? '#a85b50' : '#345f79');
  return new Response(new Uint8Array(bytes), {headers:{'Content-Type':'image/webp'}});
};
