import { initCategoryFilters } from "@/scripts/category-filter";
import { initDecodeText } from "@/scripts/decode-text";
import { initDialogs } from "@/scripts/dialogs";
import { initActiveNavOnNavigation, initHeader } from "@/scripts/header";
import { initHeroGraph } from "@/scripts/hero-graph";
import { initLifeBackground } from "@/scripts/life-background";
import { initSocialPreviews } from "@/scripts/social-previews";
import { initSpotlight } from "@/scripts/spotlight";
import { initSwarmBackground } from "@/scripts/swarm-background";
import { initTabPrefetch } from "@/scripts/tab-prefetch";

/**
 * Os pequenos comportamentos do site. As trocas de página substituem o documento sem recarregar (ClientRouter), então
 * cada um começa a cada carregamento de página e para antes da próxima troca.
 */
let cleanups: (() => void)[] = [];

document.addEventListener("astro:page-load", () => {
  cleanups = [
    initHeader(),
    initDecodeText(),
    initCategoryFilters(),
    initDialogs(),
    initHeroGraph(),
    initLifeBackground(),
    initSwarmBackground(),
    initSocialPreviews(),
  ];
});

document.addEventListener("astro:before-swap", () => {
  cleanups.forEach((cleanup) => cleanup());
  cleanups = [];
});

initSpotlight();
initActiveNavOnNavigation();
initTabPrefetch();
