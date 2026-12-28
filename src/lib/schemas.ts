/**
 * Schemas do frontmatter, um por coleção de conteúdo. O frontmatter é YAML escrito à mão, então cada campo é validado e
 * normalizado aqui: um erro de digitação faz o build falhar com uma mensagem indicando o arquivo e o campo, em vez de
 * deixar um card vazio sem aviso. As mensagens de erro são em português porque quem edita o conteúdo as lê.
 *
 * Zod puro, sem imports do Astro, para que os scripts do mural (Node puro) e os testes compartilhem estes schemas.
 */
import { z } from "zod";

const text = z
  .string()
  .nullish()
  .transform((value) => (value ?? "").trim());

/** Normaliza datas digitadas à mão, como "2027-11-1", para que sejam ordenadas e comparadas como strings ISO. */
export function isoDate(value: unknown): string {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  const date = value == null ? "" : String(value).trim();
  const [, year, month, day] = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(date) ?? [];
  return year && month && day
    ? `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`
    : date;
}

// O YAML lê uma data sem aspas como Date e uma entre aspas como string; as duas são aceitas.
const optionalDate = z
  .union([z.string(), z.date()])
  .nullish()
  .transform(isoDate)
  .refine((date) => date === "" || /^\d{4}-\d{2}-\d{2}$/.test(date), {
    message: 'Use uma data no formato "AAAA-MM-DD" ou deixe vazio.',
  });

const requiredDate = optionalDate.refine((date) => date !== "", {
  message: 'Informe a data no formato "AAAA-MM-DD".',
});

/**
 * Um link que sai do site: vazio (sem link) ou uma URL http(s) absoluta, para que um erro de digitação nunca vire um
 * link relativo.
 */
const externalUrl = text.refine(
  (url) => url === "" || /^https?:\/\//i.test(url),
  {
    message:
      'Use um endereço completo começando com "https://" ou deixe vazio.',
  },
);

/** Como `externalUrl`, mas também aceita links de e-mail. */
const contactUrl = text.refine(
  (url) => url === "" || /^(https?:\/\/|mailto:)/i.test(url),
  {
    message:
      'Use um endereço começando com "https://" ou "mailto:", ou deixe vazio.',
  },
);

/** Uma imagem em `public/` (começando com "/") ou externa. */
const image = text.refine(
  (src) => src === "" || src.startsWith("/") || /^https?:\/\//i.test(src),
  {
    message:
      'Use um caminho em public/ começando com "/" (ex.: "/images/eventos/foto.png"), um endereço "https://" ou deixe vazio.',
  },
);

const strings = z
  .array(z.union([z.string(), z.number()]).nullable())
  .nullish()
  .transform((values) =>
    (values ?? []).map((value) => String(value ?? "").trim()).filter(Boolean),
  );

const title = z.string().trim().min(1, "Informe o título.");

const link = z.object({ label: text, url: contactUrl });

/** Os contatos de uma pessoa, só endereços: o ícone de cada um vem do domínio (veja `contact-icon.ts`). */
const contactLinks = z
  .array(contactUrl)
  .nullish()
  .transform((links) => (links ?? []).filter(Boolean));

/** Toda coleção pode segurar um arquivo com `draft: true`. */
const publication = { draft: z.boolean().default(false) };

// Os horários dos eventos são digitados à mão ("9:00", "09:00h", "08h às 18h"); reescreve cada horário neles como
// HH:MM.
export const clockTime = (value: string): string =>
  value.replace(
    /\b(\d{1,2})\s*(?::|h)\s*(\d{2})?\s*h?\b/gi,
    (_, h: string, m?: string) => `${h.padStart(2, "0")}:${m ?? "00"}`,
  );

export const eventoSchema = z.object({
  ...publication,
  title,
  date: requiredDate,
  time: text.transform(clockTime),
  location: text,
  category: text,
  organizer: text,
  image,
  url: externalUrl,
  /** "past" ou "upcoming" sobrepõe a data; vazio deixa a data decidir. */
  status: z
    .enum(["", "upcoming", "past"], {
      message: 'Use "upcoming", "past" ou deixe vazio.',
    })
    .nullish()
    .transform((status) => status ?? ""),
});

export const projetoSchema = z.object({
  ...publication,
  title,
  author: text,
  description: text,
  image,
  url: externalUrl,
  featured: z.boolean().default(false),
  month_project: z.boolean().default(false),
});

export const ACERVO_CATEGORIAS = [
  "Introdução à Computação",
  "Programação",
  "Algoritmos e Estruturas de Dados",
  "Desenvolvimento Web",
  "Inteligência Artificial",
  "Redes de Computadores",
  "Cibersegurança",
  "Sistemas Operacionais",
  "Matemática",
  "Ferramentas",
  "Diversos",
] as const;

export const recursoSchema = z.object({
  ...publication,
  title,
  type: text,
  author: text,
  category: z.enum(ACERVO_CATEGORIAS, {
    message: `Use uma destas categorias: ${ACERVO_CATEGORIAS.join(", ")}.`,
  }),
  description: text,
  url: externalUrl,
  image,
});

/** Livros, separados dos cursos e das plataformas de aprendizagem. */
export const livroSchema = z.object({
  ...publication,
  title,
  author: title,
  category: z.enum(ACERVO_CATEGORIAS, {
    message: `Use uma destas categorias: ${ACERVO_CATEGORIAS.join(", ")}.`,
  }),
  description: text,
  url: externalUrl.refine((url) => url !== "", {
    message: "Informe o link oficial da obra.",
  }),
  image,
  language: text,
});

export const manualSchema = z.object({
  ...publication,
  title,
  description: text,
  category: text.transform((category) => category || "Geral"),
  updated: optionalDate,
  related: z.array(link).default([]),
});

export const avisoSchema = z.object({
  ...publication,
  title,
  date: requiredDate,
  important: z.boolean().default(false),
});

export const produtoSchema = z.object({
  ...publication,
  title,
  price: text,
  images: z.array(image).default([]),
  sizes: strings,
  availability: text,
  whatsapp: text,
});

export const gestaoSchema = z.object({
  demo: z.boolean().default(false),
  intro: text,
  members: z
    .array(
      z.object({
        name: title,
        role: text,
        bio: text,
        photo: image,
        highlight: z.boolean().default(false),
        links: contactLinks,
      }),
    )
    .default([]),
});

/** Um contribuidor do site, não confundir com a contribuição do mural (`contribuicaoSchema`). */
export const contribuidorSchema = z.object({
  ...publication,
  name: title,
  bio: text,
  photo: image,
  highlight: z.boolean().default(false),
  work: text,
  links: contactLinks,
});

export const siteSchema = z.object({
  whatsapp: text,
  submit_project_url: externalUrl,
  vote_url: externalUrl,
  instagram_url: externalUrl,
  github_url: externalUrl,
  discord_url: externalUrl,
  instagram_followers: text,
  instagram_following: text,
  // A grade do preview tem três colunas, e uma fileira incompleta deixaria um buraco.
  instagram_posts: z
    .array(image)
    .refine((posts) => posts.length > 0 && posts.length % 3 === 0, {
      message: "Use 3, 6 ou outro múltiplo de 3 imagens.",
    }),
  gestao_periodo: text,
});

export const noticiaSchema = z.object({
  ...publication,
  title,
  description: text,
  date: requiredDate,
  category: text.transform((category) => category || "Notícias"),
  author: text,
  image,
  source_url: externalUrl,
});

export const OPORTUNIDADE_STATUS = [
  "",
  "aberta",
  "encerrada",
  "cancelada",
  "sem_prazo",
  "consulta",
] as const;

export const oportunidadeSchema = z.object({
  ...publication,
  title,
  description: text,
  category: text.transform((category) => category || "Outras"),
  organization: text,
  date: optionalDate,
  deadline: optionalDate,
  status: text
    .transform((status) => status.toLowerCase())
    .pipe(
      z.enum(OPORTUNIDADE_STATUS, {
        message: `Use um destes status: ${OPORTUNIDADE_STATUS.filter(Boolean).join(", ")}, ou deixe vazio.`,
      }),
    ),
  url: externalUrl,
});

/**
 * Uma contribuição aprovada do mural, escrita por `scripts/mural-approve.ts`; posição e tamanho estão em unidades do
 * quadro.
 */
export const contribuicaoSchema = z.object({
  name: title,
  /** Ano em que o autor ingressou no curso. */
  turma: z.string().regex(/^\d{4}$/),
  image: z.string().startsWith("/images/mural/"),
  x: z.number(),
  y: z.number(),
  width: z.number().positive(),
  height: z.number().positive(),
  date: requiredDate,
  /**
   * Código do e-mail de aviso do Netlify; junto com `submission`, permite que um moderador remova a contribuição
   * depois.
   */
  code: z.string(),
  /** ID do envio no Netlify. */
  submission: z.string(),
});

export type Evento = z.infer<typeof eventoSchema>;
export type Projeto = z.infer<typeof projetoSchema>;
export type Recurso = z.infer<typeof recursoSchema>;
export type Manual = z.infer<typeof manualSchema>;
export type Aviso = z.infer<typeof avisoSchema>;
export type Produto = z.infer<typeof produtoSchema>;
export type Integrante = z.infer<typeof gestaoSchema>["members"][number];
export type Site = z.infer<typeof siteSchema>;
export type Noticia = z.infer<typeof noticiaSchema>;
export type Oportunidade = z.infer<typeof oportunidadeSchema>;
export type Contribuicao = z.infer<typeof contribuicaoSchema>;
