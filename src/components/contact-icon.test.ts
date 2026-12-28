import { contactIcon } from "@/components/contact-icon";

describe("contactIcon", () => {
  it("reconhece a rede pelo domínio, com ou sem www e em subdomínios", () => {
    expect(contactIcon("https://github.com/cacc-ufpa").label).toBe("GitHub");
    expect(contactIcon("https://codeberg.org/vanel").label).toBe("Codeberg");
    expect(contactIcon("https://www.linkedin.com/in/ana").label).toBe(
      "LinkedIn",
    );
    expect(contactIcon("https://br.linkedin.com/in/ana").label).toBe(
      "LinkedIn",
    );
  });

  it("reconhece os dois domínios de convite do Discord", () => {
    expect(contactIcon("https://discord.gg/cacc").label).toBe("Discord");
    expect(contactIcon("https://discord.com/invite/cacc").label).toBe(
      "Discord",
    );
  });

  it("trata links de e-mail como e-mail", () => {
    expect(contactIcon("mailto:ana@exemplo.com").label).toBe("E-mail");
    expect(contactIcon("MAILTO:ana@exemplo.com").label).toBe("E-mail");
  });

  it("trata qualquer outro endereço como site pessoal, mesmo se só contiver o nome de uma rede", () => {
    expect(contactIcon("https://ana.dev").label).toBe("Site pessoal");
    expect(contactIcon("https://notgithub.com/ana").label).toBe("Site pessoal");
  });
});
