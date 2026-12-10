import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { AstroIntegration } from "astro";
import sharp, { type Sharp } from "sharp";
import { replaceImageSources } from "./image-sources.ts";

/** Maior lado do arquivo que mantém o caminho original, aberto direto por quem segue um link para a imagem. */
const ORIGINAL_MAX_SIDE = 1600;
/** Maior lado da versão das páginas: cards e fotos nunca aparecem com mais de ~600 pixels CSS, então cobre telas 2x. */
const PAGE_MAX_SIDE = 1200;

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

interface PageImage {
  name: string;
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

const smallest = (...files: EncodedImage[]) =>
  files.reduce((a, b) => (b.data.length < a.data.length ? b : a));

/**
 * Reduz as imagens em `public/<dir>` só na saída do build. Quem cria conteúdo adiciona fotos e cartazes direto do
 * celular ou de uma ferramenta de design, muitas vezes com vários megabytes cada; o repositório mantém esses originais
 * e os arquivos de conteúdo não mudam. (A otimização de imagens do próprio Astro só cobre imagens importadas de `src/`.)
 *
 * Cada imagem sai duas vezes: no caminho original, e em `_astro/` com o hash do conteúdo no nome, em WebP quando fica
 * menor. O `<img>` das páginas aponta para a segunda, que o navegador pode guardar sem prazo (veja `public/_headers`).
 */
export function optimizeImages(dir = "images"): AstroIntegration {
  let assetsDir = "";
  return {
    name: "cacc:optimize-images",
    hooks: {
      "astro:config:done": ({ config }) => {
        assetsDir = config.build.assets;
      },
      "astro:build:done": async ({ dir: outDir, logger }) => {
        const out = fileURLToPath(outDir);
        await mkdir(path.join(out, assetsDir), { recursive: true });
        const pageImages = new Map<string, PageImage>();
        let before = 0;
        let after = 0;
        for (const file of await listFiles(path.join(out, dir))) {
          const ext = path.extname(file).toLowerCase();
          const encode = encoders[ext];
          const original = await readFile(file);
          let page: EncodedImage = { ext, data: original };
          if (encode) {
            const optimized = smallest(page, {
              ext,
              data: await encode(
                resized(original, ORIGINAL_MAX_SIDE),
              ).toBuffer(),
            });
            if (optimized.data !== original)
              await writeFile(file, optimized.data);
            page = smallest(optimized, {
              ext: ".webp",
              data: await toWebp(resized(original, PAGE_MAX_SIDE)).toBuffer(),
            });
          }
          before += original.length;
          after += page.data.length;

          const hash = createHash("sha256")
            .update(page.data)
            .digest("hex")
            .slice(0, 8);
          const name = `${path.parse(file).name}.${hash}${page.ext}`;
          pageImages.set(
            `/${path.relative(out, file).split(path.sep).join("/")}`,
            { name, data: page.data },
          );
        }

        const used = new Set<PageImage>();
        for (const file of await listFiles(out)) {
          if (path.extname(file) !== ".html") continue;
          const html = await readFile(file, "utf8");
          await writeFile(
            file,
            replaceImageSources(html, (src) => {
              const image = pageImages.get(src);
              if (!image) return undefined;
              used.add(image);
              return `/${assetsDir}/${encodeURIComponent(image.name)}`;
            }),
          );
        }
        for (const { name, data } of used)
          await writeFile(path.join(out, assetsDir, name), data);
        if (before > 0) {
          const mb = (bytes: number) => (bytes / 1024 / 1024).toFixed(1);
          logger.info(`Imagens em /${dir}: ${mb(before)} MB → ${mb(after)} MB`);
        }
      },
    },
  };
}
