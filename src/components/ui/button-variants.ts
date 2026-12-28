import { cva } from "class-variance-authority";

/** Compartilhado pelo componente Button (ilhas React) e por links comuns estilizados como botões nas páginas Astro. */
export const buttonVariants = cva(
  "inline-flex cursor-pointer items-center justify-center gap-2 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-1 focus-visible:ring-accent focus-visible:outline-none disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-accent text-ink shadow hover:bg-accent-hover",
        outline:
          "border border-paper/30 bg-ink shadow-sm hover:bg-muted hover:text-ink",
        /** Na cor de outra marca: quem usa define `--brand`, uma cor ou um degradê. */
        brand:
          "text-white transition-[filter] [background:var(--brand)] hover:brightness-115",
        secondary: "bg-deep text-paper shadow-sm hover:bg-deep/80",
      },
      size: {
        default: "h-9 px-4 py-2",
        icon: "h-9 w-9",
        cta: "h-11 px-5 text-xs font-bold uppercase shadow-none",
      },
    },
    compoundVariants: [
      {
        variant: "outline",
        size: "cta",
        class:
          "border-paper/60 bg-transparent font-normal hover:border-paper hover:bg-paper hover:text-ink",
      },
    ],
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);
