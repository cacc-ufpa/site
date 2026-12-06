export const NAV = [
  { href: "/", label: "Início" },
  { href: "/noticias", label: "Notícias" },
  { href: "/eventos", label: "Eventos" },
  { href: "/oportunidades", label: "Oportunidades" },
  { href: "/projetos", label: "Projetos" },
  { href: "/vida-academica", label: "Vida Acadêmica" },
  { href: "/gestao", label: "Gestão" },
  { href: "/lojinha", label: "Lojinha" },
  { href: "/contribuidores", label: "Contribuidores" },
] as const;

/**
 * No build as páginas são arquivos `.html` (`build.format: "file"`) e a página inicial é `/index.html`, mas os links não
 * têm a extensão nem o `index`.
 */
const linkPath = (pathname: string) => pathname.replace(/(index)?\.html$/, "");

/** Uma seção continua ativa nas suas subpáginas. */
export function isNavActive(href: string, pathname: string): boolean {
  const path = linkPath(pathname);
  if (href === "/vida-academica" && path === "/biblioteca") return true;
  return href === "/"
    ? path === "/"
    : path === href || path.startsWith(`${href}/`);
}

/** O link leva à página que já está aberta, e não a uma subpágina nem a uma âncora dela. */
export const isCurrentPage = (href: string, pathname: string) =>
  href === linkPath(pathname);
