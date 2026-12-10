import { replaceImageSources } from "./image-sources";

const replacementFor = (src: string) =>
  src === "/images/a.png" ? "/_astro/a.12345678.webp" : undefined;

describe("replaceImageSources", () => {
  it("troca o src das imagens conhecidas, em qualquer posição da tag", () => {
    expect(
      replaceImageSources(
        '<img src="/images/a.png" alt=""><img alt="A" src="/images/a.png">',
        replacementFor,
      ),
    ).toBe(
      '<img src="/_astro/a.12345678.webp" alt=""><img alt="A" src="/_astro/a.12345678.webp">',
    );
  });

  it("mantém imagens externas, links e metadados", () => {
    const html =
      '<meta content="/images/a.png"><a href="/images/a.png"><img src="https://exemplo.com/images/a.png"></a>';
    expect(replaceImageSources(html, replacementFor)).toBe(html);
  });
});
