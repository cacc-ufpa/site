/// <reference types="vitest/config" />
import { getViteConfig } from "astro/config";

// Reaproveita a configuração do Vite do próprio site (aliases, React), para que os testes importem os módulos
// exatamente como as páginas.
export default getViteConfig({
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    include: ["{src,scripts,integrations}/**/*.test.ts"],
  },
});
