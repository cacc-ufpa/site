import { NAV } from "@/lib/nav";

/** Menos que o `max-age` de `public/_headers`, para renovar cada página antes de o navegador precisar confirmá-la. */
const RENEW_AFTER_MS = 4 * 60_000;
const CHECK_EVERY_MS = 30_000;
/** Quantas imagens de cada página aparecem sem rolar, no máximo, numa tela grande. */
const IMAGES_ABOVE_THE_FOLD = 4;

/** O que a página precisa para aparecer completa: o CSS que só ela usa e as imagens do topo, só as do próprio site. */
export function pageAssets(page: Document, origin: string) {
  const ownUrls = (urls: (string | null)[]) => [
    ...new Set(
      urls
        .map((url) => new URL(url ?? "", origin))
        .filter((url) => url.origin === origin)
        .map((url) => url.href),
    ),
  ];
  const attributes = (selector: string, name: string) =>
    [...page.querySelectorAll(selector)].map((el) => el.getAttribute(name));
  const images = new Set(attributes("main img[src]:not(dialog img)", "src"));
  return {
    styles: ownUrls(attributes('head link[rel="stylesheet"]', "href")),
    images: ownUrls([...images].slice(0, IMAGES_ABOVE_THE_FOLD)),
  };
}

const requestedStyles = new Set<string>();
/**
 * Guardar os elementos mantém as imagens na memória do documento, que o ClientRouter não troca, então elas aparecem no
 * mesmo quadro que a página nova, sem passar pelo lazy loading.
 */
const loadedImages = new Map<string, HTMLImageElement>();

function prefetchAssets({ styles, images }: ReturnType<typeof pageAssets>) {
  for (const href of styles) {
    if (requestedStyles.has(href)) continue;
    requestedStyles.add(href);
    fetch(href, { priority: "low" }).catch(() => requestedStyles.delete(href));
  }
  for (const src of images) {
    if (loadedImages.has(src)) continue;
    const image = new Image();
    loadedImages.set(src, image);
    image.fetchPriority = "low";
    image.src = src;
    image.decode().catch(() => loadedImages.delete(src));
  }
}

/** Uma imagem criada antes do `load` da janela o atrasaria, e com ele o `astro:page-load` que inicia os scripts. */
const windowLoaded = new Promise<void>((resolve) => {
  if (document.readyState === "complete") resolve();
  else window.addEventListener("load", () => resolve(), { once: true });
});

async function prefetchPage(href: string) {
  // `no-cache` confirma a cópia guardada com o servidor, o que recomeça a contagem do `max-age`.
  const response = await fetch(href, { cache: "no-cache", priority: "low" });
  if (!response.ok) return;
  const html = await response.text();
  await windowLoaded;
  const page = new DOMParser().parseFromString(html, "text/html");
  prefetchAssets(pageAssets(page, location.origin));
}

function savesData(): boolean {
  // Só o Chrome tem a Network Information API, que não está nos tipos do TypeScript.
  const { connection } = navigator as Navigator & {
    connection?: { saveData: boolean; effectiveType: string };
  };
  return (
    !!connection &&
    (connection.saveData || connection.effectiveType.includes("2g"))
  );
}

const tabsAreVisible = () =>
  [...document.querySelectorAll(".site-header nav a")].some(
    (tab) => tab.getClientRects().length > 0,
  );

/**
 * Mantém as páginas das abas do cabeçalho prontas para o clique enquanto as abas estão na tela: no desktop, sempre; no
 * celular, com o menu aberto. O pré-carregamento do Astro busca cada página uma vez só, e a cópia vence enquanto a
 * pessoa lê.
 */
export function initTabPrefetch(): void {
  let prefetchedAt = -Infinity;
  const prefetchTabs = () => {
    if (
      document.hidden ||
      !navigator.onLine ||
      Date.now() - prefetchedAt < RENEW_AFTER_MS ||
      !tabsAreVisible() ||
      savesData()
    )
      return;
    prefetchedAt = Date.now();
    for (const { href } of NAV) prefetchPage(href).catch(() => {});
  };

  prefetchTabs();
  setInterval(prefetchTabs, CHECK_EVERY_MS);
  document.addEventListener("visibilitychange", prefetchTabs);
  // Abrir o menu do celular mostra as abas. O cabeçalho trata o clique antes de ele chegar ao documento.
  document.addEventListener("click", prefetchTabs);
}
