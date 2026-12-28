import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { initSocialPreviews } from "@/scripts/social-previews";

let setVisible: (target: Element, isIntersecting: boolean) => void;
let cleanup = () => {};

beforeEach(() => {
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(
        callback: (
          entries: { target: Element; isIntersecting: boolean }[],
        ) => void,
      ) {
        setVisible = (target, isIntersecting) =>
          callback([{ target, isIntersecting }]);
      }
      observe() {}
      disconnect() {}
    },
  );
  document.body.innerHTML = `
<div data-social-preview></div>`;
  cleanup = initSocialPreviews();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

describe("initSocialPreviews", () => {
  it("anima o preview só enquanto ele está na tela", () => {
    const preview = document.querySelector("[data-social-preview]")!;
    expect(preview).not.toHaveAttribute("data-playing");
    setVisible(preview, true);
    expect(preview).toHaveAttribute("data-playing");
    setVisible(preview, false);
    expect(preview).not.toHaveAttribute("data-playing");
  });
});
