# Arquitetura

O site é totalmente estático: `astro build` lê o Markdown em `content/`, gera cada página como HTML em `dist/` e o Netlify serve esses arquivos. Não há código de servidor, banco de dados nem login. As únicas partes interativas que precisam de React são as ferramentas do mural.

## Organização do projeto

| Caminho                  | O que contém                                                                                                                                                                       |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `content/`               | Uma pasta por coleção, um arquivo Markdown por item (veja o guia de conteúdo).                                                                                                     |
| `src/content.config.ts`  | Declara as coleções: qual pasta cada uma lê e qual schema a valida.                                                                                                                |
| `src/lib/schemas.ts`     | Schemas Zod do frontmatter de cada coleção. Zod puro, para que os scripts do mural (Node puro) também os usem.                                                                     |
| `src/lib/content.ts`     | Regras puras compartilhadas por páginas e testes: o dia de hoje em Belém, eventos passados, oportunidades abertas, formatação de datas e preços.                                   |
| `src/lib/collections.ts` | O que cada página lê: só entradas publicadas, ordenadas, com o nome do arquivo como `slug`.                                                                                        |
| `src/pages/`             | Um arquivo por rota. Os arquivos `[slug].astro` geram uma página por entrada de notícias e manuais.                                                                                |
| `src/layouts/Base.astro` | Tags do head, cabeçalho, rodapé e a configuração de troca de página compartilhada por todas as páginas.                                                                            |
| `src/components/`        | Componentes Astro (cards em `cards/`), as ilhas React do mural em `mural/` e os poucos primitivos de UI em `ui/`.                                                                  |
| `src/scripts/`           | Pequenos scripts de navegador: títulos que se decodificam, spotlight dos cards, cabeçalho, pré-carregamento das abas, filtros por categoria, diálogos da lojinha, fundos animados. |
| `scripts/`               | Scripts de moderação do mural executados pelo GitHub Actions e o gerador do banner do README (`node scripts/readme-banner.ts`).                                                    |
| `integrations/`          | Integração do Astro que reduz as imagens depois do build e aponta as páginas para as versões reduzidas.                                                                            |
| `public/_redirects`      | Redirecionamentos do Netlify a partir de endereços de páginas removidas.                                                                                                           |
| `public/_headers`        | Cabeçalhos HTTP do Netlify: o tempo que o navegador reaproveita cada arquivo (veja [PERFORMANCE.md](PERFORMANCE.md)).                                                              |

## Como uma página é gerada

Uma página chama as funções de `src/lib/collections.ts`, que leem uma coleção pela camada de conteúdo do Astro. O frontmatter de cada arquivo passa pelo seu schema em `src/lib/schemas.ts`: um título ausente, uma data malformada ou um status desconhecido fazem o build falhar indicando o arquivo e o campo, em vez de publicar um card vazio. Os schemas também normalizam os valores (texto sem espaços nas pontas, datas ISO, valores padrão), então os componentes nunca lidam com YAML cru.

As páginas são componentes `.astro` renderizados no build. Os ícones (`lucide-react`) viram SVG puro nessa etapa, então não enviam JavaScript.

## Interatividade

- **Trocas de página** usam o `ClientRouter` do Astro: os links trocam a página sem recarregar tudo. Assim que a troca começa, `header.ts` marca a aba de destino e desliza o sublinhado até ela, sem esperar a página nova chegar. Como as páginas são pré-carregadas, veja [PERFORMANCE.md](PERFORMANCE.md).
- **Comportamentos pequenos** ficam em `src/scripts/`, em TypeScript puro. `site.ts` os inicia a cada `astro:page-load` e os encerra em `astro:before-swap`, para que listeners e frames de animação não se acumulem entre trocas de página. As páginas marcam onde um script atua com atributos `data-*` (`data-decode`, `data-filter`, `data-dialog-open`).
- **Fundos animados** são canvas desenhados por scripts de `src/scripts/`: um grafo 3D no hero da página inicial (`hero-graph.ts`, com o modelo em `graph-3d.ts`), que gira ao arrastar e desce por trás dos blocos das redes sociais, o Jogo da Vida atrás do rodapé e um enxame de boids atrás da página de contribuidores (`swarm.ts`, em bandos de tamanho sorteado que nunca se fundem, para a tela não terminar com poucos bandos enormes). Uma página com fundo próprio passa `animatedBackground` ao `Base.astro`, e o rodapé fica transparente e sem o Jogo da Vida. Os fundos pausam fora da tela e mostram um quadro parado para quem prefere movimento reduzido.
- **Os previews das redes sociais** na página inicial (`src/components/social/`) imitam a tela de cada rede em HTML, animados só com CSS. `social-previews.ts` marca com `data-playing` os que estão na tela, e as animações só existem com essa marca. O estado de base é a cena completa, então ela aparece inteira sem JavaScript e com movimento reduzido. Eles não são clicáveis: os itens só se destacam com o mouse em cima, e o brilho na cor da rede segue o mouse pelo mesmo `card-spotlight` dos cards. Por serem só ilustração, os leitores de tela os ignoram; o botão do bloco já leva à rede.
- **O cabeçalho** fica transparente no topo da página e vira uma barra flutuante, com fundo desfocado, quando a página rola (`data-floating`, em `header.ts`). O nome de view transition que o mantém parado na troca de página fica na barra, e não no `<header>`: um ancestral com esse nome isolaria o `backdrop-filter`, que deixaria de desfocar a página.
- **Os filtros por categoria** renderizam todos os itens no HTML; o script só mostra e esconde. Os detalhes dos produtos da lojinha são `<dialog>`s nativos.
- **O mural** é o único React: o quadro na página inicial (`client:only`, porque uma contribuição a caminho de `/mural/enviar` vive na memória do navegador) e as ferramentas de desenho em `/mural/enviar` (`client:load`). Os primitivos de UI em `src/components/ui/` são feitos com Base UI.

## Nome e título nos buscadores

O título de cada página é `CACC/UFPA – <página>` (`Base.astro`); na página inicial, `<página>` é "Centro Acadêmico de Ciência da Computação". A página inicial também declara o nome do site, "CACC/UFPA", em um bloco de dados estruturados `WebSite`, que é o que o Google usa para mostrar o nome no lugar do domínio acima de cada resultado. O `og:site_name` repete esse nome. O Google só atualiza o resultado quando volta a visitar o site; no Search Console, "Inspeção de URL" → "Solicitar indexação" acelera isso.

## Datas e o rebuild diário

Os próximos eventos e as oportunidades abertas dependem da data de hoje, calculada no fuso de Belém (`today()` em `src/lib/content.ts`). Como as páginas são estáticas, `.github/workflows/daily-rebuild.yml` aciona um build hook do Netlify todo dia à meia-noite em Belém, para que um evento passe para "passados" no dia seguinte mesmo sem commit.

Configuração: crie um build hook no Netlify (Site configuration → Build & deploy → Build hooks) e salve a URL como o secret `NETLIFY_BUILD_HOOK` do repositório no GitHub.

## Decisões

- **Astro em vez de TanStack Start.** O site é conteúdo lido por estudantes; só o mural precisa de estado no navegador. A renderização no servidor exigia uma função e uma configuração de cache na CDN para servir páginas iguais para todos, e enviava React e o roteador a todo visitante. Um build estático serve HTML puro, valida o conteúdo no build e restringe o React às duas páginas que o usam.
- **Páginas estáticas com rebuild diário em vez de renderizar a cada requisição.** O único dado que muda sem commit é "que dia é hoje". Um rebuild por dia mantém as listas por data corretas sem custo em tempo de execução; commits de conteúdo continuam publicando na hora.
- **Scripts puros em vez de ilhas React para comportamentos pequenos.** Os filtros, os títulos que se decodificam e os fundos precisam de poucos event listeners cada. Escrevê-los como ilhas enviaria React para todas as páginas.
- **Imagens ficam em `public/images` em vez de `src/assets`.** Os arquivos de conteúdo apontam para caminhos `/images/...` que os editores já conhecem; `astro:assets` exigiria importar cada imagem no código. A integração `cacc:optimize-images` as reduz em `dist/` e troca o `src` nas páginas.
- **Base UI em vez de Radix para os primitivos de UI restantes.** Restam só cinco primitivos (button, checkbox, dialog, slider, input), todos dentro do mural. O Base UI é mantido pela equipe que criou o Radix e é para onde o shadcn/ui está migrando; seus atributos de estado `data-*` também se mapeiam direto para variantes do Tailwind.
- **Redirecionamentos em `public/_redirects`.** Páginas internas antigas (`/eventos/:slug` e outras) redirecionam com um parâmetro, o que um build estático não consegue expressar como páginas; o Netlify aplica o arquivo antes de servir.
- **Padrões das ferramentas em vez de regras próprias.** Prettier, ESLint e TypeScript usam os presets sem regras locais (as exceções estão comentadas no `tsconfig.json`), então não há estilo próprio para combinar ou manter, e a configuração bate com o que a documentação das ferramentas espera.
- **Título longo na página inicial.** O Google mostra a mesma tag `<title>` da aba do navegador, então não dá para ter um título curto na aba e um descritivo na busca. O título só com "CACC/UFPA" deixava o resultado sem dizer do que se trata o site, então a aba da página inicial também mostra o título longo.
- **Previews das redes desenhados no site em vez de capturas de tela ou do embed do Instagram.** Uma captura envelhece e fica ilegível no celular. O embed carregaria scripts e cookies de terceiros em toda visita e cobre o perfil com um pedido de login. O custo é que os posts e os repositórios mostrados são escolhidos à mão: os números de seguidores, por exemplo, ficam em `content/site.md` e só mudam quando alguém os edita.
- **Redes sociais logo abaixo do hero, antes das notícias.** A prioridade é levar quem chega às redes do CACC. Os blocos são baixos, para os três caberem em cerca de uma tela no desktop.
- **Logotipos e cores das próprias redes nos blocos sociais.** É a única exceção ao lilás como cor de ação: a cor da marca diz para onde o botão leva e o destaca no fundo escuro. Os logotipos ficam em branco, como os guias das marcas permitem em fundo escuro.
- **Grafo numa grade de células no hero.** Desenhado em ASCII, as arestas só tinham quatro direções (`- | / \`) e pareciam tortas; em linhas contínuas, o grafo virava o visual genérico de "rede" de sites de tecnologia. Quadrados de 2 px numa grade de 3 px, como as células do Jogo da Vida do rodapé, ficam entre os dois. Os nós são sorteados com semente fixa, já no formato da tela, para as arestas não se esticarem no celular.
- **Português como idioma do projeto.** O site é mantido por estudantes do CACC; documentação, comentários, commits, PRs e issues em português deixam o histórico legível para qualquer colaborador. Identificadores continuam em inglês, como no ecossistema das ferramentas. As regras estão no [CLAUDE.md](../CLAUDE.md).
