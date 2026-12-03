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

/**
 * O que muda ao salvar a escolha de pastas de um favorito. Só mexe nas pastas que o recrutador vê:
 * pastas restritas de colegas nunca entram nem saem por aqui.
 */
export function mudancasPastas(atuais: number[], escolhidas: number[], visiveis: number[]) {
  const ver = new Set(visiveis);
  const tem = new Set(atuais);
  const quer = new Set(escolhidas.filter((id) => ver.has(id)));
  return {
    adicionar: [...quer].filter((id) => !tem.has(id)),
    remover: atuais.filter((id) => ver.has(id) && !quer.has(id)),
    // pastas onde o favorito continua e que este recrutador não vê
    restantes: atuais.filter((id) => !ver.has(id)),
  };
}

// Motivos de quem tira um candidato das próprias pastas enquanto ele segue em pastas restritas de colegas.
// `carimbo` é o texto curto do carimbo vermelho; "organizando" não gera carimbo.
export const MOTIVOS_REMOCAO = {
  reprovado: { rotulo: "Entrevistado e não aprovado", carimbo: "Reprovado" },
  recusou: { rotulo: "Recusou a proposta", carimbo: "Recusou" },
  sem_resposta: { rotulo: "Não respondeu", carimbo: "Sem resposta" },
  fora_perfil: { rotulo: "Não combina com a vaga", carimbo: "Fora do perfil" },
  outro: { rotulo: "Outro motivo", carimbo: "Observação" },
} as const;
export type MotivoRemocao = keyof typeof MOTIVOS_REMOCAO;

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
