# Parceria com Marco Marques: bloco desligado (reversível)

Desligado em 17/12/2026 a pedido da Tetê. A ruptura pode não ser definitiva, então nada foi apagado.

Esta pasta fica FORA de `public/`, portanto nada daqui vai para o site publicado.

## Como reativar

1. Mover os dois arquivos desta pasta de volta para `public/videos/`:
   - `parceria-marco-marques-web.mp4`
   - `parceria-marco-marques-poster.jpg`
2. Em `src/config/site.ts`, trocar `features.partnershipMarco` para `true`.
3. `npm run build`, conferir `/sobre`, commit e push no `main`.

Alternativa: `git revert` do commit de desligamento. Ponto de retorno: tag `pre-remocao-parceria-marco`.

O bloco vive em `src/components/sections/PartnershipMarco.astro` e é chamado por `src/pages/sobre.astro`.
Original do vídeo também em `clientes/tete-santos/ativos/tete/video-parceria/` (hub).
Antes de reativar: conferir o termo de cessão de imagem e voz (ver `_log.md` de 14/07/2026).
