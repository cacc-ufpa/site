/** O `src` de um `<img>`, e um caminho de `/images/` entre as props de uma ilha React, que o Astro serializa no HTML. */
const IMAGE_SOURCES =
  /(?<=<img\b[^>]*?\ssrc=")[^"]+(?=")|(?<=&quot;)\/images\/[^"&]+(?=&quot;)/g;

const decodeAmpersands = (src: string) => src.replace(/&(amp|#38);/g, "&");

export const findImageSources = (html: string) =>
  (html.match(IMAGE_SOURCES) ?? []).map(decodeAmpersands);

/** Troca cada imagem que está em `sources`. O resto do HTML (links, Open Graph) mantém o endereço original. */
export const replaceImageSources = (
  html: string,
  sources: ReadonlyMap<string, string>,
) =>
  html.replace(
    IMAGE_SOURCES,
    (src) => sources.get(decodeAmpersands(src)) ?? src,
  );
