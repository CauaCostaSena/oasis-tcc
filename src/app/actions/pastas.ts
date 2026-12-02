"use server";

import { refresh } from "next/cache";
import { db } from "@/lib/db";
import { LOGIN_VALIDO } from "@/lib/github";
import { empresaAtual } from "@/lib/session";
import { pastasVisiveis, podeAdministrar } from "@/lib/visibilidade";

const MAX_PASTAS = 30;
const nomeLimpo = (n: string) => n.trim().replace(/\s+/g, " ").slice(0, 40);

// Todas devolvem a mensagem de erro, se houver. O filtro de pastas visíveis impede mexer em pasta
// de outra empresa ou numa pasta que este recrutador não vê.

export type Compartilhar = { todos: boolean; membros: number[] };

/** Só ids de recrutadores desta empresa, sem o próprio criador. */
async function membrosValidos(empresaId: number, criadorId: number, ids: number[]) {
  const ok = await db.recrutador.findMany({ where: { empresaId, id: { in: ids.filter((i) => i !== criadorId) } }, select: { id: true } });
  return ok.map((r) => r.id);
}

export async function criarPasta(nomeBruto: string, c: Compartilhar = { todos: true, membros: [] }): Promise<string | undefined> {
  const empresa = await empresaAtual();
  const nome = nomeLimpo(nomeBruto);
  if (!nome) return "Dê um nome à pasta.";
  if ((await db.pasta.count({ where: { empresaId: empresa.id } })) >= MAX_PASTAS) {
    return `Limite de ${MAX_PASTAS} pastas atingido.`;
  }
  const membros = c.todos ? [] : await membrosValidos(empresa.id, empresa.recrutador.id, c.membros);
  await db.pasta.create({
    data: {
      empresaId: empresa.id,
      nome,
      criadorId: empresa.recrutador.id,
      todos: c.todos,
      membros: { create: membros.map((recrutadorId) => ({ recrutadorId })) },
    },
  });
  refresh();
}

/** A pasta, se este recrutador puder administrá-la (criador, ou pasta antiga sem criador). */
async function pastaAdministravel(id: number) {
  const empresa = await empresaAtual();
  const pasta = await db.pasta.findFirst({ where: { id, ...pastasVisiveis(empresa.id, empresa.recrutador.id) } });
  if (!pasta) return { erro: "Pasta não encontrada." } as const;
  if (!podeAdministrar(pasta, empresa.recrutador.id)) return { erro: "Só quem criou a pasta pode fazer isso." } as const;
  return { pasta, empresa } as const;
}

export async function renomearPasta(id: number, nomeBruto: string): Promise<string | undefined> {
  const nome = nomeLimpo(nomeBruto);
  if (!nome) return "Dê um nome à pasta.";
  const r = await pastaAdministravel(id);
  if ("erro" in r) return r.erro;
  await db.pasta.update({ where: { id }, data: { nome } });
  refresh();
}

export async function compartilharPasta(id: number, c: Compartilhar): Promise<string | undefined> {
  const r = await pastaAdministravel(id);
  if ("erro" in r) return r.erro;
  // Pasta antiga sem criador: quem define o compartilhamento passa a ser o criador (senão ela sumiria para ele).
  const criadorId = r.pasta.criadorId ?? r.empresa.recrutador.id;
  const membros = c.todos ? [] : await membrosValidos(r.empresa.id, criadorId, c.membros);
  await db.$transaction([
    db.pastaMembro.deleteMany({ where: { pastaId: id } }),
    db.pasta.update({
      where: { id },
      data: { todos: c.todos, criadorId, membros: { create: membros.map((recrutadorId) => ({ recrutadorId })) } },
    }),
  ]);
  refresh();
}

/** Os favoritos da pasta não são apagados: voltam para "Sem pasta" (onDelete: SetNull). Os portfólios dela, sim. */
export async function excluirPasta(id: number): Promise<string | undefined> {
  const r = await pastaAdministravel(id);
  if ("erro" in r) return r.erro;
  await db.pasta.delete({ where: { id } });
  refresh();
}

export async function moverFavorito(login: string, pastaId: number | null): Promise<string | undefined> {
  const empresa = await empresaAtual();
  if (!LOGIN_VALIDO.test(login)) return "Usuário inválido.";
  const visiveis = pastasVisiveis(empresa.id, empresa.recrutador.id);
  const pasta = pastaId === null ? null : await db.pasta.findFirst({ where: { id: pastaId, ...visiveis } });
  if (pastaId !== null && !pasta) return "Pasta não encontrada.";
  const fav = await db.favorito.findUnique({ where: { empresaId_githubLogin: { empresaId: empresa.id, githubLogin: login } } });
  if (!fav) return "Favorito não encontrado.";
  // Não tira o favorito de uma pasta que este recrutador não vê (pasta privada de outra pessoa).
  if (fav.pastaId !== null && !(await db.pasta.findFirst({ where: { id: fav.pastaId, ...visiveis }, select: { id: true } }))) {
    return "Este favorito está numa pasta que você não tem acesso.";
  }
  await db.favorito.update({
    where: { empresaId_githubLogin: { empresaId: empresa.id, githubLogin: login } },
    data: { pastaId, recrutadorId: empresa.recrutador.id },
  });
  // Avisa os outros recrutadores (sino). Só em pasta de todos, para não revelar o nome de uma pasta restrita.
  if (pasta?.todos) {
    await db.notificacao.create({
      data: {
        empresaId: empresa.id,
        autorId: empresa.recrutador.id,
        texto: `${empresa.recrutador.nome} adicionou @${login} à pasta “${pasta.nome}”.`,
        link: `/favoritos?pasta=${pasta.id}`,
      },
    });
  }
  refresh();
}
