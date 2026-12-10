# Desempenho

Como o site continua rápido na primeira visita, quando ainda não há nada no cache do navegador.

## HTML estático

Cada página é gerada como um arquivo HTML (veja [ARCHITECTURE.md](ARCHITECTURE.md)), que o Netlify serve pela sua CDN. Markdown, YAML e os schemas de conteúdo rodam só no build; o navegador não baixa nenhum deles.

## JavaScript só onde é preciso

As páginas enviam um bundle pequeno com os scripts de `src/scripts/` e o roteador de troca de página do Astro. O React só carrega na página inicial (o quadro do mural) e em `/mural/enviar` (as ferramentas de desenho); o quadro carrega depois do resto da página, já que é `client:only`.

## Imagens

- `integrations/optimize-images.ts` roda depois do build e gera duas versões de cada imagem de `public/images`. O repositório mantém os originais, e os arquivos de conteúdo continuam apontando para `/images/...`.
  - **No caminho original**, para links diretos e o quadro do mural: no máximo 1600 px no lado maior, PNG com paleta ou JPEG com mozjpeg.
  - **Em `/_astro/`, com o hash do conteúdo no nome**, para o `<img>` das páginas, que o build reescreve: WebP com no máximo 1200 px (os cards nunca aparecem com mais de ~600 px CSS), ou a versão acima quando ela é menor, como em capturas de tela com poucas cores.
- O log do build mostra o total dos originais e o das versões das páginas (de cerca de 19 MB para cerca de 2 MB).
- As imagens dos cards carregam sob demanda (lazy loading).

## Fundos animados

Os fundos de canvas (veja [ARCHITECTURE.md](ARCHITECTURE.md)) não podem pesar na rolagem do celular. O grafo do hero desenha no máximo a 30 quadros por segundo e o Jogo da Vida avança em passos de 200 ms; os dois param fora da tela. O grafo só é montado de novo quando o tamanho do hero muda (uns 10 ms com 240 nós no desktop). O enxame de contribuidores fica sempre na tela e se move continuamente, então tem limites próprios:

- desenha no máximo a 30 quadros por segundo, mesmo em telas de 60 ou 120 Hz;
- o canvas usa no máximo 1,5 pixel físico por pixel CSS, em vez dos 3 de muitos celulares;
- a altura é `100lvh`, a da janela com a barra de endereço recolhida, para que a barra aparecendo e sumindo ao rolar não redimensione (e recrie) o canvas;
- o aquecimento que organiza os bandos antes da primeira pintura (240 passos da simulação, uns 180 ms com 600 boids no desktop) roda em fatias de 4 ms por quadro, e o canvas só aparece, num fade, quando ele termina. Feito de uma vez no `astro:page-load`, ele travava a transição da troca de página no meio.

## Links pré-carregam a página

O `ClientRouter` busca a página nova com um `fetch` comum, então a troca só dispensa a rede quando o cache HTTP do navegador pode entregar o que foi pré-carregado sem confirmar com o servidor. Medido em produção, uma ida e volta ao Netlify leva de 0,2 s a 1,2 s mesmo com a página já no cache da CDN.

- **O que é pré-carregado.** As abas do cabeçalho pré-carregam quando aparecem na tela (`data-astro-prefetch="viewport"` em `Header.astro`): no desktop, ao abrir qualquer página; no celular, ao abrir o menu. Os outros links internos pré-carregam quando o cursor passa sobre eles ou no toque (`prefetch` em `astro.config.ts`).
- **Por quanto tempo vale.** O Netlify serve tudo com `max-age=0, must-revalidate`, o que obrigaria o navegador a confirmar até uma página que acabou de baixar. `public/_headers` define 5 minutos para tudo, e nesse prazo a página pré-carregada é usada direto, e um ano para `/_astro/`, onde o nome de cada arquivo muda com o conteúdo. O cache da CDN do Netlify não muda; ele continua sendo invalidado a cada deploy.

## Decisões

- **Limitar o enxame em vez de desligá-lo no celular.** Quadros a 30 por segundo e escala de 1,5 cortam a maior parte do custo sem mudança visível em linhas finas e lentas, e a página continua igual em todos os aparelhos.
- **Aquecer o enxame em fatias na thread principal em vez de num Web Worker.** As fatias tiram o aquecimento da transição com poucas linhas no mesmo arquivo; o worker o tiraria da thread principal de vez, mas exigiria outro arquivo e serializar o estado do enxame. O custo é o fundo surgir cerca de 1 s depois do clique no desktop, já com a página na tela.
- **Reescrever o `src` no build em vez de mudar o caminho das imagens no conteúdo.** Quem edita continua usando `/images/...` com o arquivo que tiver. O nome com hash permite guardar a imagem por um ano sem que uma foto trocada continue aparecendo na versão antiga.
- **Pré-carregar ao aparecer na tela só as abas do cabeçalho.** Pré-carregar todo link visível baixaria a maior parte do site na página inicial, que aponta para tudo; as abas são 8 páginas de HTML de poucas dezenas de KB, e sem isso o celular, que não tem cursor, só pré-carregaria no toque.
- **Cache de 5 minutos no navegador em vez de `stale-while-revalidate` ou de guardar as páginas em memória.** Quem visitou há pouco pode ver uma página com até 5 minutos de atraso depois de um deploy, o que não importa para um rebuild diário ou para a aprovação de uma contribuição no mural. O `stale-while-revalidate` mostraria por mais tempo um HTML que pode apontar para um JavaScript que o deploy seguinte removeu; guardar o HTML em memória e entregá-lo ao `ClientRouter` funcionaria, mas substituiria o pré-carregamento do Astro por código próprio.
