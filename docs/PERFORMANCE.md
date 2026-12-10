# Desempenho

Como o site continua rápido na primeira visita, quando ainda não há nada no cache do navegador.

## HTML estático

Cada página é gerada como um arquivo HTML (veja [ARCHITECTURE.md](ARCHITECTURE.md)), que o Netlify serve pela sua CDN. Markdown, YAML e os schemas de conteúdo rodam só no build; o navegador não baixa nenhum deles.

## JavaScript só onde é preciso

As páginas enviam um bundle pequeno com os scripts de `src/scripts/` e o roteador de troca de página do Astro. O React só carrega na página inicial (o quadro do mural) e em `/mural/enviar` (as ferramentas de desenho); o quadro carrega depois do resto da página, já que é `client:only`.

## Imagens

- `integrations/optimize-images.ts` roda depois do build. O repositório mantém os originais, e os arquivos de conteúdo continuam com o caminho `/images/...` ou o endereço de outro site.
  - **Toda imagem que uma página mostra** ganha uma versão em `/_astro/`, com o hash do conteúdo no nome, e o build aponta a página para ela: WebP com no máximo 1200 px (os cards nunca aparecem com mais de ~600 px CSS), ou o formato original quando ele é menor, como em capturas de tela com poucas cores. Isso inclui as contribuições do mural, que chegam ao React pelas props da ilha.
  - **As imagens de outros sites** são baixadas a cada build e servidas pelo nosso domínio. Quando o download falha, ou o formato não é PNG, JPEG nem WebP, o build avisa no log e a página continua usando o endereço original.
  - **Os arquivos de `public/images`** também são recomprimidos no caminho original, para links diretos, com no máximo 1600 px.
- O log do build mostra o total das imagens das páginas antes e depois (de cerca de 10 MB para menos de 2 MB).
- As imagens dos cards carregam sob demanda (lazy loading), exceto as do topo das abas, que são pré-carregadas (veja abaixo).

## Fundos animados

Os fundos de canvas (veja [ARCHITECTURE.md](ARCHITECTURE.md)) não podem pesar na rolagem do celular. O grafo do hero desenha no máximo a 30 quadros por segundo e o Jogo da Vida avança em passos de 200 ms; os dois param fora da tela. O grafo só é montado de novo quando o tamanho do hero muda (uns 10 ms com 240 nós no desktop). O enxame de contribuidores fica sempre na tela e se move continuamente, então tem limites próprios:

- desenha no máximo a 30 quadros por segundo, mesmo em telas de 60 ou 120 Hz;
- o canvas usa no máximo 1,5 pixel físico por pixel CSS, em vez dos 3 de muitos celulares;
- a altura é `100lvh`, a da janela com a barra de endereço recolhida, para que a barra aparecendo e sumindo ao rolar não redimensione (e recrie) o canvas;
- o aquecimento que organiza os bandos antes da primeira pintura (240 passos da simulação, uns 180 ms com 600 boids no desktop) roda em fatias de 4 ms por quadro, e o canvas só aparece, num fade, quando ele termina. Feito de uma vez no `astro:page-load`, ele travava a transição da troca de página no meio.

## Links pré-carregam a página

O `ClientRouter` busca a página nova com um `fetch` comum e espera o CSS que só ela usa, então a troca só dispensa a rede quando o cache HTTP do navegador pode entregar os dois sem confirmar com o servidor. Medido em produção, uma ida e volta ao Netlify leva de 80 ms, com a conexão aberta, a mais de 300 ms.

- **Abas do cabeçalho** (`src/scripts/tab-prefetch.ts`). Enquanto as abas estão na tela (no desktop, sempre; no celular, com o menu aberto), o script mantém prontos o HTML de cada uma, o CSS dela e as imagens do site entre as quatro primeiras do conteúdo. O HTML é renovado a cada 4 minutos com o site visível, e ao voltar para ele, antes de vencerem os 5 minutos do cache. As imagens ficam na memória do documento e aparecem junto com a página. Nada é pré-carregado com economia de dados ou em conexões 2G.
- **Outros links internos** pré-carregam o HTML quando o cursor passa sobre eles ou no toque (`prefetch` em `astro.config.ts`), uma vez por visita.
- **Uma imagem que o build não conseguiu baixar** não é pré-carregada e aparece depois da troca, no tempo do servidor dela.

O Netlify serve tudo com `max-age=0, must-revalidate`, o que obrigaria o navegador a confirmar até uma página que acabou de baixar. `public/_headers` define 5 minutos para tudo e um ano para `/_astro/`, onde o nome de cada arquivo muda com o conteúdo. O cache da CDN do Netlify não muda; ele continua sendo invalidado a cada deploy.

## Decisões

- **Limitar o enxame em vez de desligá-lo no celular.** Quadros a 30 por segundo e escala de 1,5 cortam a maior parte do custo sem mudança visível em linhas finas e lentas, e a página continua igual em todos os aparelhos.
- **Aquecer o enxame em fatias na thread principal em vez de num Web Worker.** As fatias tiram o aquecimento da transição com poucas linhas no mesmo arquivo; o worker o tiraria da thread principal de vez, mas exigiria outro arquivo e serializar o estado do enxame. O custo é o fundo surgir cerca de 1 s depois do clique no desktop, já com a página na tela.
- **Reescrever o `src` no build em vez de mudar o caminho das imagens no conteúdo.** Quem edita continua usando `/images/...` com o arquivo que tiver. O nome com hash permite guardar a imagem por um ano sem que uma foto trocada continue aparecendo na versão antiga.
- **Baixar as imagens de outros sites no build em vez de guardá-las no repositório.** Vale para qualquer endereço que alguém use no conteúdo, sem um passo manual, e a página não depende do outro servidor nem conta a ele quem a visitou. O custo é o build depender da rede, por isso uma falha só mantém o endereço original.
- **Pré-carregar sem esperar o cursor só as abas do cabeçalho.** Pré-carregar todo link visível baixaria a maior parte do site na página inicial, que aponta para tudo. Sem as abas, o celular, que não tem cursor, só pré-carregaria no toque.
- **Script próprio para as abas em vez do pré-carregamento do Astro.** O do Astro busca cada página uma única vez por documento, que o `ClientRouter` nunca troca: passados os 5 minutos do cache, o clique voltava a esperar o servidor. Ele também não busca o CSS nem as imagens da página.
- **Só as primeiras imagens de cada aba.** O pré-carregamento gasta dados até de quem nunca abre a aba; quatro cobrem o que aparece sem rolar, e as outras têm tempo de carregar durante a rolagem.
- **Cache de 5 minutos para o HTML em vez de `stale-while-revalidate` ou de guardar as páginas em memória.** Quem visitou há pouco pode ver uma página com até 5 minutos de atraso depois de um deploy, o que não importa para um rebuild diário ou para a aprovação de uma contribuição no mural. O `stale-while-revalidate` mostraria por mais tempo um HTML que pode apontar para um JavaScript que o deploy seguinte removeu; guardar o HTML em memória e entregá-lo ao `ClientRouter` funcionaria, mas substituiria o pré-carregamento do Astro por código próprio.
