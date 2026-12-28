import { describe, expect, it } from "vitest";
import type { z } from "zod";
import {
  clockTime,
  contribuicaoSchema,
  eventoSchema,
  gestaoSchema,
  isoDate,
  oportunidadeSchema,
  siteSchema,
} from "@/lib/schemas";

/** Os campos que uma validação rejeitou, por caminho. */
const rejected = (result: z.ZodSafeParseResult<unknown>) =>
  result.error?.issues.map((issue) => issue.path.join(".")) ?? [];

describe("clockTime", () => {
  it("reescreve horários digitados à mão como HH:MM", () => {
    expect(clockTime("9:00")).toBe("09:00");
    expect(clockTime("09:00h")).toBe("09:00");
    expect(clockTime("9h30")).toBe("09:30");
    expect(clockTime("19h")).toBe("19:00");
  });

  it("reescreve as duas pontas de um intervalo de horário e mantém texto sem horário", () => {
    expect(clockTime("08h às 18h")).toBe("08:00 às 18:00");
    expect(clockTime("A definir")).toBe("A definir");
  });
});

describe("isoDate", () => {
  it("completa com zero meses e dias de um dígito", () => {
    expect(isoDate("2027-11-1")).toBe("2027-11-01");
    expect(isoDate("2027-3-9")).toBe("2027-03-09");
  });

  it("aceita o Date que o YAML cria a partir de uma data sem aspas", () => {
    expect(isoDate(new Date("2026-12-01T00:00:00Z"))).toBe("2026-12-01");
  });

  it("mantém qualquer outro valor como foi digitado, para o schema rejeitar", () => {
    expect(isoDate("AAAA-MM-DD")).toBe("AAAA-MM-DD");
    expect(isoDate(undefined)).toBe("");
  });
});

describe("eventoSchema", () => {
  const evento = { title: "Oficina", date: "2026-12-1", time: "9h" };

  it("normaliza data e horário e preenche os valores padrão", () => {
    expect(eventoSchema.parse(evento)).toMatchObject({
      date: "2026-12-01",
      time: "09:00",
      status: "",
      url: "",
      draft: false,
    });
  });

  it("rejeita uma data de exemplo, um link relativo e um status desconhecido", () => {
    expect(
      rejected(eventoSchema.safeParse({ ...evento, date: "AAAA-MM-DD" })),
    ).toEqual(["date"]);
    expect(
      rejected(eventoSchema.safeParse({ ...evento, url: "sympla.com.br/x" })),
    ).toEqual(["url"]);
    expect(
      rejected(eventoSchema.safeParse({ ...evento, status: "cancelled" })),
    ).toEqual(["status"]);
  });

  it("exige um título", () => {
    expect(rejected(eventoSchema.safeParse({ date: "2026-12-01" }))).toEqual([
      "title",
    ]);
  });
});

describe("oportunidadeSchema", () => {
  it("aceita o status em maiúsculas ou minúsculas e preenche os valores padrão", () => {
    expect(
      oportunidadeSchema.parse({
        title: "Vaga",
        status: "Aberta",
      }),
    ).toMatchObject({
      status: "aberta",
      category: "Outras",
      deadline: "",
    });
  });

  it("rejeita um status que o site não conhece", () => {
    expect(
      rejected(
        oportunidadeSchema.safeParse({ title: "Vaga", status: "aberto" }),
      ),
    ).toEqual(["status"]);
  });
});

describe("gestaoSchema", () => {
  it("aceita links de e-mail para os integrantes", () => {
    const parsed = gestaoSchema.parse({
      members: [{ name: "Ana", links: ["mailto:a@b.c"] }],
    });
    expect(parsed.members[0]?.links).toEqual(["mailto:a@b.c"]);
  });
});

describe("siteSchema", () => {
  const post = "/images/eventos/aws.jpg";

  it("só aceita posts do Instagram que completam as fileiras do preview", () => {
    const parse = (count: number) =>
      siteSchema.safeParse({ instagram_posts: Array(count).fill(post) })
        .success;
    expect([3, 6].every(parse)).toBe(true);
    expect([0, 4, 7].some(parse)).toBe(false);
  });
});

describe("contribuicaoSchema", () => {
  it("exige os campos que o script de aprovação escreve", () => {
    expect(
      rejected(
        contribuicaoSchema.safeParse({
          name: "Ana",
          turma: "2024",
          image: "/images/mural/a.png",
          x: 0,
          y: 0,
          width: 10,
          height: 10,
          date: "2026-12-01",
        }),
      ),
    ).toEqual(["code", "submission"]);
  });
});
