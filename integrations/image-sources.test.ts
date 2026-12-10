import { findImageSources, replaceImageSources } from "./image-sources";

const sources = new Map([
  ["/images/a.png", "/_astro/a.12345678.webp"],
  ["https://exemplo.com/b?w=1&h=2", "/_astro/b.12345678.webp"],
]);

describe("findImageSources", () => {
  it("encontra imagens do site, de outros sites e das props das ilhas", () => {
    expect(
      findImageSources(
        '<img alt="A" src="/images/a.png"><img src="https://exemplo.com/b?w=1&#38;h=2"><astro-island props="{&quot;image&quot;:[0,&quot;/images/mural/c.png&quot;]}">',
      ),
    ).toEqual([
      "/images/a.png",
      "https://exemplo.com/b?w=1&h=2",
      "/images/mural/c.png",
    ]);
  });
});

describe("replaceImageSources", () => {
  it("troca as imagens conhecidas", () => {
    expect(
      replaceImageSources(
        '<img src="/images/a.png" alt=""><img src="https://exemplo.com/b?w=1&amp;h=2"><astro-island props="[0,&quot;/images/a.png&quot;]">',
        sources,
      ),
    ).toBe(
      '<img src="/_astro/a.12345678.webp" alt=""><img src="/_astro/b.12345678.webp"><astro-island props="[0,&quot;/_astro/a.12345678.webp&quot;]">',
    );
  });

  it("mantém imagens desconhecidas, links e metadados", () => {
    const html =
      '<meta content="/images/a.png"><a href="/images/a.png"><img src="/images/outra.png"></a>';
    expect(replaceImageSources(html, sources)).toBe(html);
  });
});
