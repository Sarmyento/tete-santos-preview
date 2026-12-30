// Código do imóvel -> URL. Lido por lib/redirecionar.js (Pages Functions).
import { getListings } from '../../lib/listings';

export async function GET() {
  const listings = getListings().filter((l) => l.id);
  // Os códigos equivalentes entram primeiro: o código publicado sempre prevalece.
  const mapa = Object.fromEntries([
    ...listings.flatMap((l) => l.aliases.map((a) => [a.toLowerCase(), l.slug])),
    ...listings.map((l) => [l.id.toLowerCase(), l.slug]),
  ]);
  return new Response(JSON.stringify(mapa), { headers: { 'content-type': 'application/json' } });
}
