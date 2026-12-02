// Quem vê e quem administra uma pasta. Sem dependências: testado em logica.test.mjs.

type PastaRegra = { todos: boolean; criadorId: number | null; membros: { recrutadorId: number }[] };

/** Vê: pasta de todos, o criador ou um membro. */
export const podeVerPasta = (p: PastaRegra, recrutadorId: number) =>
  p.todos || p.criadorId === recrutadorId || p.membros.some((m) => m.recrutadorId === recrutadorId);

/** Renomeia, compartilha e exclui: o criador; pastas antigas (sem criador) qualquer um da empresa. */
export const podeAdministrar = (p: { criadorId: number | null }, recrutadorId: number) =>
  p.criadorId === null || p.criadorId === recrutadorId;

/** O mesmo `podeVerPasta`, como filtro do Prisma. */
export const pastasVisiveis = (empresaId: number, recrutadorId: number) => ({
  empresaId,
  OR: [{ todos: true }, { criadorId: recrutadorId }, { membros: { some: { recrutadorId } } }],
});

export const RESULTADOS = {
  sem_resposta: "Sem resposta",
  em_conversa: "Em conversa",
  entrevista: "Entrevista marcada",
  recusou: "Recusou",
} as const;
export type Resultado = keyof typeof RESULTADOS;

export const CANAIS = { email: "E-mail", telefone: "Telefone", linkedin: "LinkedIn", outro: "Outro" } as const;
export type Canal = keyof typeof CANAIS;

// Cores do portfólio (capa de vidro). Escuras o bastante para o texto branco da capa ter contraste.
export const CORES_PORTFOLIO = ["#0f766e", "#0e7490", "#1d4ed8", "#6d28d9", "#be185d", "#b45309", "#4d7c0f", "#334155"];
