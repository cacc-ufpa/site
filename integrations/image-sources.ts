/**
 * Troca o `src` de cada `<img>` pelo que `replacementFor` devolver, se devolver algo. O resto do HTML (links, Open Graph)
 * mantém o caminho original.
 */
export const replaceImageSources = (
  html: string,
  replacementFor: (src: string) => string | undefined,
) =>
  html.replace(
    /(<img\b[^>]*?\ssrc=")([^"]+)(?=")/g,
    (_, start: string, src: string) => start + (replacementFor(src) ?? src),
  );
