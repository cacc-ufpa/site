import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { AstroIntegration } from "astro";
import sharp, { type Sharp } from "sharp";
import { findImageSources, replaceImageSources } from "./image-sources.ts";

/** Maior lado do arquivo que mantém o caminho original, aberto direto por quem segue um link para a imagem. */
const ORIGINAL_MAX_SIDE = 1600;
/** Maior lado da versão das páginas: cards e fotos nunca aparecem com mais de ~600 pixels CSS, então cobre telas 2x. */
const PAGE_MAX_SIDE = 1200;
const DOWNLOAD_TIMEOUT_MS = 15_000;

const toWebp = (image: Sharp) => image.webp({ quality: 80 });
const encoders: Record<string, (image: Sharp) => Sharp> = {
  ".png": (image) => image.png({ palette: true, quality: 80, effort: 10 }),
  ".jpg": (image) => image.jpeg({ quality: 78, mozjpeg: true }),
  ".jpeg": (image) => image.jpeg({ quality: 78, mozjpeg: true }),
  ".webp": toWebp,
};

interface EncodedImage {
  ext: string;
  data: Buffer;
}

async function listFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, {
    withFileTypes: true,
    recursive: true,
  }).catch(() => []);
  return entries
    .filter((e) => e.isFile())
    .map((e) => path.join(e.parentPath, e.name));
}

/** rotate() aplica a orientação do EXIF, que a recodificação descartaria junto com o resto dos metadados. */
const resized = (original: Buffer, maxSide: number) =>
  sharp(original).rotate().resize({
    width: maxSide,
    height: maxSide,
    fit: "inside",
    withoutEnlargement: true,
  });

/** Recomprime a imagem no próprio arquivo, sem mudar o formato, quando o resultado é menor. */
async function shrinkInPlace(file: string): Promise<void> {
  const encode = encoders[path.extname(file).toLowerCase()];
  if (!encode) return;
  const original = await readFile(file);
  const shrunk = await encode(resized(original, ORIGINAL_MAX_SIDE)).toBuffer();
  if (shrunk.length < original.length) await writeFile(file, shrunk);
}

/** A versão WebP de `original`, ou `current` quando ela já é menor, como em capturas de tela com poucas cores. */
async function pageVersion(
  original: Buffer,
  current: EncodedImage,
): Promise<EncodedImage> {
  const webp = await toWebp(resized(original, PAGE_MAX_SIDE)).toBuffer();
  return webp.length < current.data.length
    ? { ext: ".webp", data: webp }
    : current;
}

async function download(url: string): Promise<EncodedImage> {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`resposta ${response.status}`);
  const data = Buffer.from(await response.arrayBuffer());
  // O formato vem do conteúdo, e não do endereço. Um SVG de outro site fica de fora porque poderia executar scripts se
  // fosse aberto a partir do nosso domínio.
  const { format } = await sharp(data).metadata();
  const ext = `.${format}`;
  if (!encoders[ext]) throw new Error(`formato ${format} não aceito`);
  return { ext, data };
}

/** O nome do arquivo na origem, só com caracteres que não precisam ser codificados numa URL, e o hash do conteúdo. */
function hashedName(src: string, { ext, data }: EncodedImage): string {
  const { pathname } = new URL(src, "https://localhost");
  const name = path.posix
    .parse(decodeURIComponent(pathname))
    .name.replace(/[^\w-]+/g, "-");
  const hash = createHash("sha256").update(data).digest("hex").slice(0, 8);
  return `${name}.${hash}${ext}`;
}

/**
 * Reduz as imagens só na saída do build. Quem cria conteúdo adiciona fotos e cartazes direto do celular ou de uma
 * ferramenta de design, muitas vezes com vários megabytes cada, ou aponta para uma imagem de outro site; o repositório
 * mantém os originais e os arquivos de conteúdo não mudam. (A otimização de imagens do próprio Astro só cobre imagens
 * importadas de `src/`.)
 *
 * As imagens de `public/<dir>` são recomprimidas no caminho original. Além disso, toda imagem que uma página mostra
 * ganha uma versão em `_astro/` com o hash do conteúdo no nome, que o navegador pode guardar sem prazo (veja
 * `public/_headers`), e a página passa a apontar para ela.
 */
export function optimizeImages(dir = "images"): AstroIntegration {
  let assetsDir = "";
  let publicDir = "";
  return {
    name: "cacc:optimize-images",
    hooks: {
      "astro:config:done": ({ config }) => {
        assetsDir = config.build.assets;
        publicDir = fileURLToPath(config.publicDir);
      },
      "astro:build:done": async ({ dir: outDir, logger }) => {
        const out = fileURLToPath(outDir);
        await Promise.all(
          (await listFiles(path.join(out, dir))).map(shrinkInPlace),
        );

        const pages = await Promise.all(
          (await listFiles(out))
            .filter((file) => path.extname(file) === ".html")
            .map(async (file) => ({
              file,
              html: await readFile(file, "utf8"),
            })),
        );
        const sources = new Set(
          pages.flatMap(({ html }) => findImageSources(html)),
        );

        let before = 0;
        let after = 0;
        const replacements = new Map<string, string>();
        const addPageVersion = async (src: string) => {
          let original: Buffer;
          let image: EncodedImage;
          if (src.startsWith("/")) {
            const file = decodeURIComponent(src);
            const ext = path.extname(file).toLowerCase();
            original = await readFile(path.join(publicDir, file));
            image = { ext, data: await readFile(path.join(out, file)) };
            if (encoders[ext]) image = await pageVersion(original, image);
          } else {
            const downloaded = await download(src);
            original = downloaded.data;
            image = await pageVersion(original, downloaded);
          }
          before += original.length;
          after += image.data.length;
          const name = hashedName(src, image);
          await writeFile(path.join(out, assetsDir, name), image.data);
          replacements.set(src, `/${assetsDir}/${name}`);
        };

        await mkdir(path.join(out, assetsDir), { recursive: true });
        await Promise.all(
          [...sources].map((src) =>
            addPageVersion(src).catch((error: unknown) =>
              logger.warn(
                `A imagem ${src} continua no endereço original: ${error instanceof Error ? error.message : error}`,
              ),
            ),
          ),
        );
        await Promise.all(
          pages.map(({ file, html }) =>
            writeFile(file, replaceImageSources(html, replacements)),
          ),
        );

        const mb = (bytes: number) => (bytes / 1024 / 1024).toFixed(1);
        logger.info(
          `${replacements.size} imagens nas páginas: ${mb(before)} MB → ${mb(after)} MB`,
        );
      },
    },
  };
}
