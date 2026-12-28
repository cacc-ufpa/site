# Guia de conteúdo e manutenção — CACC/UFPA

Este manual documenta o **comportamento implementado no código**: os campos aceitos estão em `src/lib/schemas.ts` e as regras de exibição em `src/lib/content.ts` e `src/lib/collections.ts`. Os modelos estão em `content/<colecao>/modelo.md.example`; todos são exemplos, **não são dados oficiais**.

## 1. Como funciona o site

- O site é estático, feito com Astro e Tailwind; as páginas mantêm a estética escura do CACC.
- Os arquivos `content/**/*.md` são lidos durante a compilação; o conteúdo não é atualizado em tempo real. Após o commit e o deploy, as páginas refletem os novos arquivos.
- Cada campo do frontmatter é validado na compilação. Um campo obrigatório ausente, uma data em formato errado ou um valor fora da lista permitida **faz o build falhar** com uma mensagem que indica o arquivo e o campo: corrija e rode `npm run build` de novo.
- Listas que dependem da data (próximos eventos, oportunidades abertas) são calculadas no build, no fuso de Belém. O site é recompilado todo dia à meia-noite, então um evento passa para "passados" no dia seguinte sem precisar de commit.
- Nas coleções com página interna, o nome do arquivo vira o _slug_: `content/manuais/conectar-wifi.md` → `/manuais/conectar-wifi`. Evite espaços, acentos e maiúsculas no nome.
- `---` delimita o **frontmatter YAML** (metadados). O texto abaixo é **Markdown**. Campos YAML sempre devem estar escritos com a grafia indicada.
- Imagens em `public/images/eventos/capa.jpg` são referenciadas por `/images/eventos/capa.jpg`; não use `public/` no caminho HTML.
- Modelos `.md.example` **não** entram no site; só renomeie para `.md` no momento de publicar. Esses arquivos de exemplo não devem ser copiados diretamente para a pasta publicada sem revisão.
- **Não** é um CMS com editor na web: as alterações são feitas nos arquivos do GitHub ou no projeto local. Alterar Markdown não troca a estrutura do menu, as fontes nem o layout.

### Passo a passo para uma publicação

1. Escolha a coleção e abra `modelo.md.example` nela.
2. Copie para `titulo-descritivo.md` na **mesma pasta**; deixe o arquivo `.example` intacto.
3. Edite os campos do frontmatter. No YAML, listas usam `- item` e valores com caracteres especiais podem exigir aspas.
4. Preencha o corpo com Markdown, sem credenciais, dados pessoais sensíveis, conteúdos sem autorização ou fatos não conferidos.
5. Em qualquer coleção, `draft: true` esconde o item até a revisão. Para publicar, apague a linha (o padrão é publicado).
6. Rode `npm run format` (o CI recusa arquivos fora do padrão do Prettier, inclusive `.md`) e `npm run build`, confira a página localmente e faça o commit na branch de trabalho; depois envie um PR.

## 2. Mapa das páginas

| Interface                            | Origem dos dados                                                                              | Observações                                                                                                                                          |
| ------------------------------------ | --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Início** `/`                       | `avisos`, `noticias`, `eventos`, `oportunidades`, `projetos`, `manuais`, `recursos` e `mural` | O hero fica em `src/pages/index.astro`; os dados variáveis vêm das coleções. As contribuições do mural não são editadas à mão: veja `docs/MURAL.md`. |
| **Eventos** `/eventos`               | `content/eventos/*.md`                                                                        | Separação entre próximos e passados. Cartões abrem `url` externa; não há página interna.                                                             |
| **Gestão** `/gestao`                 | `content/gestao/integrantes.md`                                                               | Um arquivo de configuração.                                                                                                                          |
| **Contribuidores** `/contribuidores` | `content/contribuidores/*.md`                                                                 | Última aba do menu; o "Feito pela comunidade" do rodapé também leva a ela.                                                                           |
| **Projetos** `/projetos`             | `content/projetos/*.md`                                                                       | Projeto do mês e lista. Cartões abrem `url` externa; não há página interna.                                                                          |
| **Lojinha** `/lojinha`               | `content/lojinha/*.md` + `content/site.md`                                                    | Catálogo com modal e pedidos por WhatsApp.                                                                                                           |
| **Vida Acadêmica** `/vida-academica` | `content/manuais/*.md`, `content/recursos/*.md`                                               | Central com Recursos de Aprendizagem e manuais.                                                                                                      |
| **Biblioteca** `/biblioteca`         | `content/biblioteca/*.md`                                                                     | Livros gratuitos com capas, busca, filtros e links externos; nenhuma página de detalhe.                                                              |
| **Manual** `/manuais/:slug`          | `content/manuais/*.md`                                                                        | Página de leitura com sumário automático; listada na seção Manuais de Vida Acadêmica.                                                                |
| **Oportunidades** `/oportunidades`   | `content/oportunidades/*.md`                                                                  | Categoria, situação e filtro de inscrições abertas. Cartões abrem `url` externa; não há página interna.                                              |
| **Notícias** `/noticias` e detalhe   | `content/noticias/*.md`                                                                       | Categoria, data e as 3 mais recentes na home.                                                                                                        |
| **Avisos** (faixa da home)           | `content/avisos/*.md`                                                                         | Somente o aviso mais recente aparece em destaque.                                                                                                    |
| **Configuração do site**             | `content/site.md`                                                                             | WhatsApp padrão, votação do projeto do mês, redes sociais e período da gestão.                                                                       |

## 3. Eventos — `content/eventos/`

Modelo: `content/eventos/modelo.md.example`.

| Campo              | Tipo                          | Uso                                                                                                                      |
| ------------------ | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `title`            | texto                         | Título do evento.                                                                                                        |
| `date`             | texto `YYYY-MM-DD`            | Data e ordenação; necessária para classificar automaticamente.                                                           |
| `time`, `location` | texto                         | Horário e local. O horário é exibido sempre como HH:MM, mesmo se digitado como "9h", "09:00h" ou "08h às 18h".           |
| `category`         | texto                         | Etiqueta: oficina, palestra, defesa etc.                                                                                 |
| `organizer`        | texto                         | Organizador.                                                                                                             |
| `image`            | caminho ou URL                | Capa; vazio usa o tratamento gráfico existente.                                                                          |
| `url`              | URL `https://...`             | Página externa aberta ao clicar no cartão (inscrição, site oficial). Vazio ou sem `http(s)://`: o cartão não é clicável. |
| `status`           | `past`, `upcoming` ou omitido | Controla listagem passada/futura.                                                                                        |

**Regra exata:** o evento é passado quando `status === "past"` **ou** quando `status !== "upcoming"` e a `date` é anterior à data atual. Portanto, `status: upcoming` **força** o evento a continuar nos próximos mesmo se a data já passou; `status: past` **força** a lista de passados. A data é comparada em formato `YYYY-MM-DD` com o dia atual no fuso `America/Belem`, o mesmo usado nos prazos das oportunidades: um evento continua entre os próximos até a meia-noite de Belém. Não há status de cancelamento implementado: não use `cancelled` esperando uma categoria própria. Para cancelar, atualize o texto e oriente os estudantes.

**Início:** o primeiro item de `proximosEventos` vira o cartão principal; os seguintes aparecem na lista à direita. O resumo do cartão principal vem do primeiro parágrafo útil do Markdown; é a única parte do corpo exibida. Escreva um parágrafo inicial curto, antes de `##`.

## 4. Projetos — `content/projetos/`

Modelo: `content/projetos/modelo.md.example`.

- `title`: título; `author`: estudantes/equipe; `description`: texto dos cards.
- `image`: foto/capa.
- `url`: repositório ou demonstração aberta ao clicar no cartão. Vazio: cartão não clicável.
- `featured: true` coloca o projeto à frente na ordenação; não garante sozinho o título **Projeto do Mês**.
- `month_project: true` faz o projeto aparecer como **Projeto do Mês**. Use em **um único arquivo**. O site pega o primeiro que encontrar depois da ordenação, se houver mais de um.
- O corpo Markdown não é exibido.
- A home mostra quatro projetos: o projeto do mês primeiro, no card comum com o tom de destaque e o rótulo **Projeto do Mês**, seguido dos primeiros da lista ordenada.
- `content/site.md` tem `submit_project_url` e `vote_url`, usados nos botões de enviar projeto e de votar no projeto do mês, no topo de `/projetos`.

## 5. Gestão — `content/gestao/integrantes.md`

- `demo`: booleano, sinaliza dados de demonstração. Deixe `false` com informações reais revisadas.
- `intro`: texto de apresentação.
- `members`: lista de integrantes, cada um com `name`, `role`, `bio`, `photo`, `highlight` (`true`/`false`) e `links` (lista de endereços, no mesmo formato e com os mesmos ícones da seção 6).
- O componente lê **o primeiro arquivo** encontrado no diretório `gestao/`; por segurança, **edite o arquivo `integrantes.md` existente e não crie outro `.md` nesta pasta**.
- O texto Markdown após o frontmatter não é usado nesse módulo.

## 6. Contribuidores — `content/contribuidores/`

Modelo: `content/contribuidores/modelo.md.example`. Um arquivo por pessoa que contribuiu com o site (não confundir com as contribuições do mural, que são desenhos no quadro).

- `name`: nome exibido; `bio`: descrição curta, opcional; `photo`: foto (caminho em `public/` ou URL, como `https://github.com/usuario.png`); vazio usa a arte padrão.
- `work`: as principais contribuições, em texto corrido.
- Em `bio` e `work`, um trecho entre `**` aparece em negrito (`**cibersegurança**`) e um entre `_`, em itálico (`_Particle Swarm Optimization_`); os dois podem se combinar (`**_Evolutionary Algorithms_ (EA)**`). Nenhuma outra marcação de Markdown é interpretada.
- `links`: lista de endereços (`https://...` ou `mailto:`), sem rótulo. Cada um vira um ícone clicável escolhido pelo domínio: GitHub, Codeberg, LinkedIn, Instagram, YouTube, Discord e e-mail têm ícone próprio; qualquer outro endereço aparece como site pessoal.
- `highlight: true` marca um contribuidor principal: o card vai para o topo, em largura total e com o visual do projeto do mês. Os demais aparecem em duas colunas. Nos dois, a foto fica à esquerda, e no celular passa para cima do texto. Cada grupo é ordenado pelo nome.
- O corpo Markdown não é exibido.

## 7. Lojinha — `content/lojinha/`

Modelo: `content/lojinha/modelo.md.example`.

- `title`, `price`: nome e preço em texto (ex.: `"R$ 35,00"`). Não há conversão numérica ou cálculo de frete.
- Um preço sem número (ex.: `"Em breve"`) indica produto ainda não à venda: o cartão aparece sem seta e não abre detalhes nem pedido.
- `images`: lista dos arquivos de foto; `images[0]` vira capa do cartão.
- `sizes`: lista de tamanhos; para adesivos use `[]`.
- `availability`: texto livre que só aparece se preenchido (por exemplo, `"Pré-venda"`). **Não representa controle automático de estoque**.
- `whatsapp`: número específico do produto; quando vazio, é usado o `whatsapp` de `content/site.md`.
- O corpo Markdown é exibido na janela de detalhes. O botão **Pedir no WhatsApp** abre uma conversa; não há checkout.

## 8. Manuais — `content/manuais/`

Modelo: `content/manuais/modelo.md.example`.

- `title`, `description`: nome e resumo.
- `category`: categoria do manual (ex.: `Primeiros passos`, `Sistemas acadêmicos`, `Procedimentos`).
- `updated`: última conferência em `YYYY-MM-DD`.
- `related`: lista de pares `label`/`url` mostrada após o artigo. Ex.:

  ```yaml
  related:
    - label: "Central de serviços"
      url: "https://exemplo.org"
  ```

- O corpo do Markdown é convertido em HTML na compilação. Quando houver **mais de dois títulos `##`** (três ou mais), o site mostra um **sumário lateral no desktop e acima do texto no celular**.
- Todos os manuais aparecem na seção **Guias e Manuais** de `/vida-academica`; cada um abre sua página em `/manuais/:slug`. Não há página que liste só os manuais.

## 9. Recursos de Aprendizagem — `content/recursos/`

Modelo: `content/recursos/modelo.md.example`.

- `title` (nome do recurso), `type` (Curso, Vídeo, Artigo, Ferramenta, Repositório, Prática, Trilha), `author` (opcional), `category`, `description`, `url`, `image`.
- Categorias válidas para os filtros atuais (use **exatamente** a grafia):
  1. Introdução à Computação
  2. Programação
  3. Algoritmos e Estruturas de Dados
  4. Desenvolvimento Web
  5. Inteligência Artificial
  6. Redes de Computadores
  7. Cibersegurança
  8. Sistemas Operacionais
  9. Matemática
  10. Ferramentas
  11. Diversos
- Cursos, laboratórios e plataformas aparecem na seção **Recursos de Aprendizagem** de `/vida-academica`, com filtro por categoria.
- Os cards são links para `url`. O corpo Markdown **não é utilizado**, portanto descreva brevemente em `description`.
- Sem imagem, o cartão mostra só o tipo, o título e a descrição.

### Biblioteca — `content/biblioteca/`

Modelo: `content/biblioteca/modelo.md.example`.

- Cada livro possui um `.md` com `title`, `author`, `category`, `description`, `url` e `image`; `language` e `draft` são opcionais.
- Uma obra só é publicada após revisão de seu link oficial. `url` é obrigatório; nenhuma página individual é gerada.
- A Biblioteca fica em `/biblioteca`, com aba própria no menu.
- A pesquisa encontra título, autor, categoria e descrição, e os filtros usam as mesmas categorias do Acervo anterior.

## 10. Avisos — `content/avisos/`

Modelo: `content/avisos/modelo.md.example`.

- `title`: título da faixa; `date`: dia de publicação `YYYY-MM-DD`.
- `important: false` → faixa **lilás**; `important: true` → faixa **cinza**, conforme o tema atual.
- O conteúdo Markdown é a mensagem da faixa. O site seleciona **o primeiro aviso depois de ordenar por data decrescente**; não há expiração automática.
- Para um aviso que deixou de ser relevante, remova/arquive o `.md` ou publique outro mais recente. Para uma matéria longa, use `noticias/`.

## 11. Notícias — `content/noticias/`

Modelo: `content/noticias/modelo.md.example`.

- `title`, `description`, `date`, `category`, `author`, `image`, `source_url` e corpo Markdown.
- `category` forma automaticamente os filtros; mantenha padrões consistentes como `Acadêmico`, `CACC`, `Pesquisa`, `Comunidade`.
- `date` é a data da notícia para ordenação **descendente**, não uma data de agendamento; publicar no futuro **não posterga** a exibição automaticamente.
- Até três notícias mais recentes aparecem na home (imagem é opcional); as demais em `/noticias`.
- `source_url` é aceito somente quando começa com `http://` ou `https://`.

## 12. Oportunidades — `content/oportunidades/`

Modelo: `content/oportunidades/modelo.md.example`.

- `title`, `description`, `category`, `organization`, `date`, `deadline`, `status`, `url`. O corpo Markdown não é exibido.
- `url`: página oficial aberta ao clicar no cartão; aceita só `http://` ou `https://`. Vazio: cartão não clicável.
- A página de oportunidades possui filtro por categoria e opção **Apenas inscrições abertas**. A home exibe até três oportunidades classificadas como abertas.
- `deadline`: `YYYY-MM-DD`, se confirmado. **Sem prazo e sem status não significa aberta**.
- `status`: `aberta`, `encerrada`, `cancelada`, `sem_prazo`, `consulta` (mostra "Consultar fonte oficial") ou vazio (situação a confirmar).
- `encerrada` e `cancelada` são sempre tratadas como fechadas, mesmo com data de inscrição futura.
- Quando existe `deadline`, o sistema considera inscrições abertas até o dia indicado (inclusive), exceto nesses dois status. Mesmo `status: aberta` com prazo passado ficará fechada.
- Sem `deadline`, apenas `status: aberta` ou `status: sem_prazo` é considerado aberto. `sem_prazo` deve ser usado apenas quando a fonte de fato não especifica data-limite.
- Confirme sempre o edital original.
- A data atual usada pelo cálculo de prazo é da zona `America/Belem`; edite a fonte se a vaga for de outro fuso e o prazo encerrar por horário.

## 13. Configuração geral — `content/site.md`

Um arquivo único: **modifique o existente**, não crie outro.

- `whatsapp`: número para a lojinha com DDI/DDD, sem caracteres extras; pode ser sobrescrito por produto.
- `submit_project_url`: endereço do formulário para estudantes enviarem um projeto à vitrine.
- `vote_url`: endereço do formulário de votação do projeto do mês.
- Os dois botões aparecem sempre em `/projetos`; com o campo vazio, o botão fica desativado.
- `instagram_url`, `github_url`, `discord_url`: endereços das redes do CACC, usados nos blocos abaixo do hero da home e nos ícones do rodapé. Com o campo vazio, o botão do bloco aparece como **Em breve**, desativado, e o ícone some do rodapé.
- `instagram_followers`, `instagram_following`: números mostrados no preview do Instagram, atualizados à mão; vazios, somem.
- `instagram_posts`: imagens da grade no preview do Instagram, em ordem. Use 3, 6 ou outro múltiplo de 3, para as fileiras ficarem completas; o build falha com outra quantidade. Guarde-as em `public/images/instagram/`, na proporção 3:4 da grade do Instagram e com cerca de 480 × 640 px: elas aparecem como miniaturas logo no topo da home, onde um cartaz grande pesaria na primeira visita.
- `gestao_periodo`: período da gestão exibido no rodapé (ex.: `"2026 — 2027"`).
- A home (hero e composição gráfica) é controlada em `src/pages/index.astro`. **Não existe um Markdown genérico que altera o layout da página inicial**.

## 14. Regras de Markdown e design

```md
## Seção que aparece no sumário

Parágrafo com **negrito**, _itálico_ e [link](https://exemplo.org).

- Lista de itens
- Outro item

| Coluna A | Coluna B |
| -------- | -------- |
| Dado 1   | Dado 2   |
```

Para blocos de código, use três crases e o nome da linguagem (por exemplo `ts`, `bash` ou `python`). O estilo `.prose-cacc` do site mantém a identidade escura do tema.

**Cuidado com segurança:** o site injeta o HTML gerado de Markdown em algumas páginas. Não aceite HTML arbitrário de pessoas não confiáveis; revise PRs e links, sobretudo imagens e URLs externas.

## 15. Checklist antes do commit

- [ ] Usei um arquivo com nome simples (`meu-titulo.md`) na pasta correta.
- [ ] Copiei o modelo e substituí TODOS os textos fictícios, fontes e caminhos.
- [ ] Confirmei título, data e categoria; datas usam `YYYY-MM-DD` entre aspas.
- [ ] Fotos e documentos são próprios/licenciados/autorizados e os caminhos existem em `public/`.
- [ ] Fontes oficiais, editais, PPCs e oportunidades foram conferidos e estão atuais.
- [ ] Apaguei `draft: true` na hora de publicar.
- [ ] Evento: conferi `status: past/upcoming` ou optei por omitir para classificação automática.
- [ ] Oportunidade: conferi status e `deadline` na fonte oficial.
- [ ] Gestão, Projeto do Mês e `site.md`: atualizei somente o singleton correto.
- [ ] Rodei `npm run format` e `npm run build` e testei mobile e desktop.
- [ ] `git diff --check` passou e nenhum conteúdo anterior foi removido sem intenção.

## 16. Onde mudar a interface, se necessário

| Objetivo                                                      | Código principal                                                                       |
| ------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Cores, fontes e elementos globais                             | `src/styles.css`                                                                       |
| Estrutura comum, cabeçalho, rodapé e menu                     | `src/layouts/Base.astro`, `src/components/Header.astro`, `src/components/Footer.astro` |
| Página inicial                                                | `src/pages/index.astro`                                                                |
| Uma página específica                                         | `src/pages/` (o caminho do arquivo é o endereço)                                       |
| Campos aceitos em cada coleção                                | `src/lib/schemas.ts`                                                                   |
| Ordenação, filtros e regras por data                          | `src/lib/collections.ts` e `src/lib/content.ts`                                        |
| Cartões e linhas de lista compartilhados por todas as páginas | `src/components/cards/`                                                                |
| Páginas de leitura (notícias e manuais)                       | `src/components/Article.astro`                                                         |
| Animações e filtros no navegador                              | `src/scripts/`                                                                         |

Não edite código apenas para publicar conteúdo regular: os templates Markdown são suficientes na maioria dos casos.

## Decisões

- **Não há coleções de Disciplinas nem de Páginas acadêmicas.** Foram removidas com suas páginas porque não tinham itens publicados, só modelos; um passo a passo acadêmico entra como manual. Os endereços antigos de Disciplinas redirecionam para `/vida-academica` (as regras de redirecionamento ficam em `public/_redirects`).
- **Só `draft: true` esconde um item**, sem um `published: false` paralelo: dois campos para o mesmo conceito deixavam combinações ambíguas (`published: true` com `draft: true`).
- **`gestao/integrantes.md` e `site.md` não têm modelo.** São arquivos únicos: o arquivo existente já mostra cada campo, e um modelo ao lado só criava uma segunda cópia para manter.
- **Eventos, projetos e oportunidades levam a sites externos.** As informações completas já vivem na página do organizador (inscrição, repositório, edital); duplicá-las aqui exigia manter dois textos em sincronia. Por isso essas coleções não têm página interna e usam um único campo `url`, o mesmo dos Recursos de Aprendizagem. Sem `url`, o cartão continua exibindo as informações, mas não é clicável. Os endereços das antigas páginas internas redirecionam para a listagem da coleção.
- **Os links da Gestão e dos contribuidores são só endereços, e o ícone vem do domínio.** Quem edita cola o link do perfil sem escolher ícone nem rótulo; o nome da rede vira o rótulo acessível.
- **Vida Acadêmica é o hub de estudos**: manuais e Recursos de Aprendizagem aparecem nele; a Biblioteca tem aba própria no menu, com a listagem `/biblioteca` (sem páginas individuais). `/manuais` e `/acervo` continuam redirecionando para `/vida-academica` para não quebrar links antigos.
