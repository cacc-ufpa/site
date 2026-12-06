import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import {
  avisoSchema,
  contribuicaoSchema,
  contribuidorSchema,
  eventoSchema,
  gestaoSchema,
  livroSchema,
  manualSchema,
  noticiaSchema,
  oportunidadeSchema,
  produtoSchema,
  projetoSchema,
  recursoSchema,
  siteSchema,
} from "@/lib/schemas";

/**
 * Lê `content/<pasta>/*.md`. Os modelos terminam em `.md.example`, então nunca entram. O id é o nome do arquivo como
 * foi escrito, o que mantém as URLs dos artigos (`/noticias/<arquivo>`) inalteradas.
 */
const markdown = (folder: string, pattern = "*.md") =>
  glob({
    pattern,
    base: `./content/${folder}`,
    generateId: ({ entry }) => entry.replace(/\.md$/, ""),
  });

export const collections = {
  eventos: defineCollection({
    loader: markdown("eventos"),
    schema: eventoSchema,
  }),
  projetos: defineCollection({
    loader: markdown("projetos"),
    schema: projetoSchema,
  }),
  recursos: defineCollection({
    loader: markdown("recursos"),
    schema: recursoSchema,
  }),
  biblioteca: defineCollection({
    loader: markdown("biblioteca"),
    schema: livroSchema,
  }),
  manuais: defineCollection({
    loader: markdown("manuais"),
    schema: manualSchema,
  }),
  avisos: defineCollection({ loader: markdown("avisos"), schema: avisoSchema }),
  lojinha: defineCollection({
    loader: markdown("lojinha"),
    schema: produtoSchema,
  }),
  gestao: defineCollection({
    loader: markdown("gestao"),
    schema: gestaoSchema,
  }),
  contribuidores: defineCollection({
    loader: markdown("contribuidores"),
    schema: contribuidorSchema,
  }),
  site: defineCollection({
    loader: markdown("", "site.md"),
    schema: siteSchema,
  }),
  noticias: defineCollection({
    loader: markdown("noticias"),
    schema: noticiaSchema,
  }),
  oportunidades: defineCollection({
    loader: markdown("oportunidades"),
    schema: oportunidadeSchema,
  }),
  mural: defineCollection({
    loader: markdown("mural"),
    schema: contribuicaoSchema,
  }),
};
