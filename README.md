<div align="center">
  <a href="https://ufpacacc.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset=".github/assets/readme-banner-dark.webp" />
      <img src=".github/assets/readme-banner-light.webp" alt="Mascote do CACC flutuando sobre uma chuva de zeros e uns" width="100%" />
    </picture>
  </a>

  <p>
    Site do Centro Acadêmico de Ciência da Computação da UFPA.<br />
    Eventos, projetos e tudo para sobreviver ao curso, feito por e para estudantes.
  </p>

  <p>
    <a href="https://ufpacacc.com"><img src="https://img.shields.io/badge/site-ufpacacc.com-8b7bd8" alt="Site: ufpacacc.com" /></a>
    <a href="https://github.com/cacc-ufpa/site/actions/workflows/ci.yml"><img src="https://github.com/cacc-ufpa/site/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
    <img src="https://img.shields.io/badge/Astro-static-BC52EE?logo=astro&logoColor=white" alt="Astro" />
    <img src="https://img.shields.io/badge/Node-24-5FA04E?logo=nodedotjs&logoColor=white" alt="Node 24" />
  </p>

  <p>
    <a href="https://ufpacacc.com"><strong>Acessar o site</strong></a> ·
    <a href="docs/CONTENT.md">Publicar conteúdo</a> ·
    <a href="docs/ARCHITECTURE.md">Arquitetura</a>
  </p>
</div>

## O que tem no site

| Página                                                | O que mostra                                                                        |
| ----------------------------------------------------- | ----------------------------------------------------------------------------------- |
| [Início](https://ufpacacc.com)                        | Aviso em destaque, próximos eventos, últimas notícias e o mural.                    |
| [Notícias](https://ufpacacc.com/noticias)             | Notícias do curso e da UFPA, como calendário e Enade.                               |
| [Eventos](https://ufpacacc.com/eventos)               | Próximos e passados, separados automaticamente pela data de hoje em Belém.          |
| [Oportunidades](https://ufpacacc.com/oportunidades)   | Bolsas, estágios, editais e monitorias, com filtro de inscrições abertas.           |
| [Projetos](https://ufpacacc.com/projetos)             | O projeto do mês e os projetos dos estudantes.                                      |
| [Vida Acadêmica](https://ufpacacc.com/vida-academica) | Manuais, cursos e plataformas de estudo.                                            |
| [Biblioteca](https://ufpacacc.com/biblioteca)         | Livros gratuitos de Computação com links para as fontes oficiais.                   |
| [Gestão](https://ufpacacc.com/gestao)                 | Quem faz parte da gestão atual do CA.                                               |
| [Lojinha](https://ufpacacc.com/lojinha)               | Camisetas, adesivos e outros produtos, com pedido pelo WhatsApp.                    |
| [Contribuidores](https://ufpacacc.com/contribuidores) | Quem ajudou a construir o site.                                                     |
| [Mural](https://ufpacacc.com/#mural)                  | Um quadro branco compartilhado onde cada estudante deixa um desenho, com moderação. |

## Como contribuir

Todo o conteúdo fica em Markdown, em [`content/`](content), uma pasta por coleção. Publicar uma notícia, um evento ou uma oportunidade é criar um arquivo a partir do `modelo.md.example` da pasta e abrir um PR; o [guia de conteúdo](docs/CONTENT.md) explica cada campo. Quem contribui com o site entra na página de [contribuidores](content/contribuidores).

Para mudanças no código, as convenções de idioma, commits e branches estão no [CLAUDE.md](CLAUDE.md).

## Desenvolvimento

Requer Node 24.

```sh
npm ci
npm run dev
```

| Script                            | O que faz                                                           |
| --------------------------------- | ------------------------------------------------------------------- |
| `npm run build`                   | Gera o site em `dist/`, validando cada arquivo de conteúdo.         |
| `npm run preview`                 | Serve o site gerado.                                                |
| `npm test`                        | Testes unitários, incluindo a verificação de sobreposição do mural. |
| `npm run typecheck`               | `astro check` (TypeScript em arquivos `.ts`, `.tsx` e `.astro`).    |
| `npm run lint`                    | ESLint.                                                             |
| `npm run format` / `format:check` | Prettier.                                                           |

O CI roda `format:check`, `typecheck`, `lint`, `test` e `build` em todo push e PR; rode os mesmos antes de enviar. O Netlify publica o `main` a cada merge e recompila o site todo dia à meia-noite de Belém.

## Documentação

| Documento                           | Para quê                                                  |
| ----------------------------------- | --------------------------------------------------------- |
| [Arquitetura](docs/ARCHITECTURE.md) | Stack, organização do projeto e como uma página é gerada. |
| [Guia de conteúdo](docs/CONTENT.md) | Para quem publica conteúdo: cada coleção e campo.         |
| [Mural](docs/MURAL.md)              | Fluxo de contribuição, moderação e regras do quadro.      |
| [Desempenho](docs/PERFORMANCE.md)   | Como as páginas ficam leves e rápidas.                    |
| [CLAUDE.md](CLAUDE.md)              | Convenções do projeto, lidas também pelo Claude Code.     |
