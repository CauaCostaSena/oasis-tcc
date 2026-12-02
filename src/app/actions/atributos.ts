"use server";

import { refresh } from "next/cache";
import { db } from "@/lib/db";
import { LOGIN_VALIDO } from "@/lib/github";
import { empresaAtual } from "@/lib/session";

const MAX_ATRIBUTOS = 20;

// Atributos da comparação manual: cada recrutador tem os seus; o recrutadorId nos filtros impede mexer nos de outro.

export async function criarAtributo(nomeBruto: string): Promise<string | undefined> {
  const { recrutador } = await empresaAtual();
  const nome = nomeBruto.trim().replace(/\s+/g, " ").slice(0, 60);
  if (!nome) return "Dê um nome ao atributo.";
  const atuais = await db.atributo.findMany({ where: { recrutadorId: recrutador.id }, select: { nome: true } });
  if (atuais.length >= MAX_ATRIBUTOS) return `Limite de ${MAX_ATRIBUTOS} atributos.`;
  if (atuais.some((a) => a.nome.toLowerCase() === nome.toLowerCase())) return "Você já tem esse atributo.";
  await db.atributo.create({ data: { recrutadorId: recrutador.id, nome } });
  refresh();
}

export async function excluirAtributo(id: number): Promise<string | undefined> {
  const { recrutador } = await empresaAtual();
  const { count } = await db.atributo.deleteMany({ where: { id, recrutadorId: recrutador.id } });
  if (!count) return "Atributo não encontrado.";
  refresh();
}

/** Marca ou desmarca o atributo para o candidato. */
export async function alternarMarca(atributoId: number, login: string, marcado: boolean): Promise<string | undefined> {
  const { recrutador } = await empresaAtual();
  if (!LOGIN_VALIDO.test(login)) return "Usuário inválido.";
  if (!(await db.atributo.findFirst({ where: { id: atributoId, recrutadorId: recrutador.id }, select: { id: true } }))) {
    return "Atributo não encontrado.";
  }
  const chave = { atributoId_githubLogin: { atributoId, githubLogin: login } };
  if (marcado) await db.marcaAtributo.upsert({ where: chave, update: {}, create: { atributoId, githubLogin: login } });
  else await db.marcaAtributo.deleteMany({ where: { atributoId, githubLogin: login } });
  refresh();
}
