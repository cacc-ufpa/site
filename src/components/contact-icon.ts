import { Globe, Mail } from "lucide-react";
import type { ComponentType, SVGProps } from "react";
import {
  CodebergIcon,
  DiscordIcon,
  GithubIcon,
  InstagramIcon,
  LinkedinIcon,
  YoutubeIcon,
} from "@/components/brand-icons";

interface ContactIcon {
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  label: string;
}

const BY_DOMAIN: Record<string, ContactIcon> = {
  "github.com": { icon: GithubIcon, label: "GitHub" },
  "codeberg.org": { icon: CodebergIcon, label: "Codeberg" },
  "discord.gg": { icon: DiscordIcon, label: "Discord" },
  "discord.com": { icon: DiscordIcon, label: "Discord" },
  "linkedin.com": { icon: LinkedinIcon, label: "LinkedIn" },
  "instagram.com": { icon: InstagramIcon, label: "Instagram" },
  "youtube.com": { icon: YoutubeIcon, label: "YouTube" },
};

const EMAIL: ContactIcon = { icon: Mail, label: "E-mail" };
const WEBSITE: ContactIcon = { icon: Globe, label: "Site pessoal" };

// O ícone vem do endereço para que quem edita o conteúdo só cole o link, sem escolher um ícone. Subdomínios, como
// br.linkedin.com, contam como o próprio domínio.
export function contactIcon(url: string): ContactIcon {
  if (/^mailto:/i.test(url)) return EMAIL;
  const host = new URL(url).hostname.replace(/^www\./, "");
  const domain = Object.keys(BY_DOMAIN).find(
    (d) => host === d || host.endsWith(`.${d}`),
  );
  return domain ? BY_DOMAIN[domain]! : WEBSITE;
}
