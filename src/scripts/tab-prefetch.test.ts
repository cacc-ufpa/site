import { pageAssets } from "@/scripts/tab-prefetch";

const ORIGIN = "https://ufpacacc.com";
const assets = (head: string, main: string) =>
  pageAssets(
    new DOMParser().parseFromString(
      `<head>${head}</head><body><main>${main}</main><footer><img src="/rodape.png"></footer></body>`,
      "text/html",
    ),
    ORIGIN,
  );

describe("pageAssets", () => {
  it("lista o CSS do próprio site", () => {
    expect(
      assets(
        '<link rel="stylesheet" href="/_astro/a.css"><link rel="stylesheet" href="https://fonts.googleapis.com/css2">',
        "",
      ).styles,
    ).toEqual([`${ORIGIN}/_astro/a.css`]);
  });

  it("lista só as primeiras imagens do conteúdo, sem repetir", () => {
    const images = ["a", "a", "b", "c", "d", "e"]
      .map((name) => `<img src="/${name}.png">`)
      .join("");
    expect(assets("", images).images).toEqual(
      ["a", "b", "c", "d"].map((name) => `${ORIGIN}/${name}.png`),
    );
  });

  it("ignora imagens externas sem buscar outras mais abaixo no lugar delas", () => {
    const images = ["https://exemplo.com/x.png", "/a.png", "/b.png", "/c.png"]
      .concat("/d.png")
      .map((src) => `<img src="${src}">`)
      .join("");
    expect(assets("", images).images).toEqual(
      ["a", "b", "c"].map((name) => `${ORIGIN}/${name}.png`),
    );
  });

  it("ignora imagens de diálogos fechados", () => {
    expect(
      assets("", '<dialog><img src="/a.png"></dialog><img src="/b.png">')
        .images,
    ).toEqual([`${ORIGIN}/b.png`]);
  });
});
