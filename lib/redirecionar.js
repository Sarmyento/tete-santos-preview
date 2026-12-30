// Endereço antigo ou digitado errado: o código no final identifica o imóvel.
const CODIGO_NO_FINAL = /(?:^|-)([a-z]{3}\d{4,})$/i;

async function paraUrlPermanente(context) {
  const url = new URL(context.request.url);
  const ultimo = url.pathname.replace(/\/+$/, '').replace(/\.html$/, '').split('/').pop();
  const codigo = ultimo.match(CODIGO_NO_FINAL)?.[1];
  if (!codigo) return null;

  const mapa = await context.env.ASSETS.fetch(new URL('/data/urls-imoveis.json', url));
  if (!mapa.ok) return null;

  const slug = (await mapa.json())[codigo.toLowerCase()];
  // 301 para a URL permanente; 302 para a lista, porque o imóvel pode voltar.
  const destino = new URL(slug ? `/${slug}` : '/imoveis', url);
  destino.search = url.search;
  return Response.redirect(destino.href, slug ? 301 : 302);
}

/** /imoveis/<código>: não existe mais página ali. Redireciona sem consultar os arquivos, porque o
 * Cloudflare ainda pode guardar a página antiga por até 7 dias. */
export async function antiga(context) {
  return (await paraUrlPermanente(context)) ?? context.next();
}

/** Raiz: só age quando a página não existe. */
export async function raiz(context) {
  const resposta = await context.next();
  if (resposta.status !== 404) return resposta;
  return (await paraUrlPermanente(context)) ?? resposta;
}
