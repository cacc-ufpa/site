/**
 * O conteúdo do site como cada página o lê: só entradas publicadas, ordenadas, com o nome do arquivo como `slug`. Cada
 * página importa só as coleções que mostra, e tudo roda no build, então nenhum conteúdo chega ao navegador como
 * JavaScript.
 */
import { getCollection, render, type CollectionEntry } from "astro:content";
import { eventoPassado, oportunidadeAberta } from "@/lib/content";
import type { Contribution } from "@/lib/mural";

const isPublished = ({ data }: { data: { draft: boolean } }) => !data.draft;

const withSlug = <T extends object>(entry: { id: string; data: T }) => ({
  slug: entry.id,
  ...entry.data,
});

const html = (entry: { rendered?: { html: string } | undefined }) =>
  entry.rendered?.html ?? "";

export async function eventos() {
  return (await getCollection("eventos", isPublished))
    .map((entry) => ({ ...withSlug(entry), body: entry.body ?? "" }))
    .sort((a, b) => a.date.localeCompare(b.date));
}
export type EventoItem = Awaited<ReturnType<typeof eventos>>[number];

export const proximosEventos = async () =>
  (await eventos()).filter((e) => !eventoPassado(e));
export const eventosPassados = async () =>
  (await eventos()).filter((e) => eventoPassado(e)).reverse();

export async function projetos() {
  return (await getCollection("projetos", isPublished))
    .map(withSlug)
    .sort(
      (a, b) =>
        Number(b.featured) - Number(a.featured) ||
        a.title.localeCompare(b.title),
    );
}
export type ProjetoItem = Awaited<ReturnType<typeof projetos>>[number];

export async function projetoDoMesEOutros() {
  const todos = await projetos();
  const doMes = todos.find((p) => p.month_project);
  return { doMes, outros: todos.filter((p) => p !== doMes) };
}

export const recursos = async () =>
  (await getCollection("recursos", isPublished)).map(withSlug);
export type RecursoItem = Awaited<ReturnType<typeof recursos>>[number];

/** Compatibilidade temporária com a home e Vida Acadêmica até o próximo commit. */
export const acervo = recursos;

export const biblioteca = async () =>
  (await getCollection("biblioteca", isPublished)).map(withSlug);
export type LivroItem = Awaited<ReturnType<typeof biblioteca>>[number];

export const manuais = async () =>
  (await getCollection("manuais", isPublished)).map(withSlug);
export type ManualItem = Awaited<ReturnType<typeof manuais>>[number];

export async function avisos() {
  return (await getCollection("avisos", isPublished))
    .map((entry) => ({
      ...withSlug(entry),
      // Um aviso fica na faixa da página inicial, então os links dele abrem em uma nova aba em vez de sair do site.
      html: html(entry).replaceAll(
        "<a ",
        '<a target="_blank" rel="noreferrer" ',
      ),
    }))
    .sort((a, b) => b.date.localeCompare(a.date));
}

export async function produtos() {
  return (await getCollection("lojinha", isPublished)).map((entry) => ({
    ...withSlug(entry),
    html: html(entry),
  }));
}
export type ProdutoItem = Awaited<ReturnType<typeof produtos>>[number];

export async function contribuidores() {
  return (await getCollection("contribuidores", isPublished))
    .map(withSlug)
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}
export type ContribuidorItem = Awaited<
  ReturnType<typeof contribuidores>
>[number];

/** Os arquivos únicos de configuração (`content/gestao/integrantes.md`, `content/site.md`). */
async function single<C extends "gestao" | "site">(collection: C) {
  const [entry] = await getCollection(collection);
  if (!entry) throw new Error(`content: falta o arquivo de ${collection}`);
  return entry.data as CollectionEntry<C>["data"];
}
export const gestao = () => single("gestao");
export const site = () => single("site");

export async function noticias() {
  return (await getCollection("noticias", isPublished))
    .map(withSlug)
    .sort(
      (a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title),
    );
}
export type NoticiaItem = Awaited<ReturnType<typeof noticias>>[number];

export async function oportunidades() {
  return (await getCollection("oportunidades", isPublished))
    .map(withSlug)
    .sort(
      (a, b) =>
        a.deadline.localeCompare(b.deadline) || b.date.localeCompare(a.date),
    );
}
export type OportunidadeItem = Awaited<
  ReturnType<typeof oportunidades>
>[number];

export const oportunidadesAbertas = async () =>
  (await oportunidades()).filter((o) => oportunidadeAberta(o));

/** Só o que o quadro mostra: as props da ilha vão parar no HTML da página, e os códigos de moderação ficam de fora. */
export const contribuicoes = async (): Promise<Contribution[]> =>
  (await getCollection("mural")).map(({ id, data }) => ({
    slug: id,
    name: data.name,
    turma: data.turma,
    image: data.image,
    x: data.x,
    y: data.y,
    width: data.width,
    height: data.height,
  }));

/** Páginas de artigo: os dados da entrada, mais o corpo renderizado e os títulos `##` para o sumário. */
export async function article<C extends "noticias" | "manuais">(collection: C) {
  const entries: CollectionEntry<C>[] = await getCollection(
    collection,
    isPublished,
  );
  return Promise.all(
    entries.map(async (entry) => {
      const { Content, headings } = await render(entry);
      const item: { slug: string } & CollectionEntry<C>["data"] = {
        slug: entry.id,
        ...entry.data,
      };
      return {
        params: { slug: entry.id },
        props: {
          item,
          Content,
          headings: headings.filter((h) => h.depth === 2),
        },
      };
    }),
  );
}
