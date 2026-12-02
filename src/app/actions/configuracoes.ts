"use server";

import bcrypt from "bcryptjs";
import { refresh } from "next/cache";
import { db } from "@/lib/db";
import { erroSenha } from "@/lib/senha";
import { empresaAtual } from "@/lib/session";

// Todas devolvem a mensagem de erro, ou undefined quando deu certo.

const FOTO_VALIDA = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
const FOTO_MAX = 400_000; // caracteres da data URL (~300 KB); o navegador já manda reduzida para 256 px

export async function salvarNome(nome: string): Promise<string | undefined> {
  const { recrutador } = await empresaAtual();
  const n = nome.trim();
  if (n.length < 2 || n.length > 40) return "O nome deve ter de 2 a 40 caracteres.";
  await db.recrutador.update({ where: { id: recrutador.id }, data: { nome: n } });
  refresh();
}

/** `dados` null remove a foto. Só PNG, JPEG ou WebP (nada de SVG, que pode carregar script). */
export async function salvarFoto(dados: string | null): Promise<string | undefined> {
  const { recrutador } = await empresaAtual();
  if (dados === null) {
    await db.$transaction([
      db.fotoRecrutador.deleteMany({ where: { recrutadorId: recrutador.id } }),
      db.recrutador.update({ where: { id: recrutador.id }, data: { fotoEm: null } }),
    ]);
  } else {
    if (dados.length > FOTO_MAX || !FOTO_VALIDA.test(dados)) return "Use uma imagem PNG, JPG ou WebP de até 2 MB.";
    await db.$transaction([
      db.fotoRecrutador.upsert({ where: { recrutadorId: recrutador.id }, update: { dados }, create: { recrutadorId: recrutador.id, dados } }),
      db.recrutador.update({ where: { id: recrutador.id }, data: { fotoEm: new Date() } }),
    ]);
  }
  refresh();
}

export async function trocarPin(atual: string, novo: string): Promise<string | undefined> {
  const { recrutador } = await empresaAtual();
  // shortcut: sem limite de tentativas, igual à entrada no perfil; adicionar bloqueio antes de produção.
  if (!(await bcrypt.compare(atual, recrutador.pinHash))) return "PIN atual incorreto.";
  if (!/^\d{4}$/.test(novo)) return "O novo PIN deve ter 4 números.";
  await db.recrutador.update({ where: { id: recrutador.id }, data: { pinHash: await bcrypt.hash(novo, 10) } });
}

export async function salvarAvisos(ligado: boolean): Promise<undefined> {
  const { recrutador } = await empresaAtual();
  await db.recrutador.update({ where: { id: recrutador.id }, data: { avisos: ligado } });
  refresh();
}

/** Nome e e-mail da empresa: valem para todos os recrutadores, então pedem a senha da empresa. */
export async function salvarEmpresa(nome: string, email: string, senha: string): Promise<string | undefined> {
  const empresa = await empresaAtual();
  const n = nome.trim();
  const e = email.trim().toLowerCase();
  if (n.length < 2) return "Informe o nome da empresa.";
  if (!/^\S+@\S+\.\S+$/.test(e)) return "E-mail inválido.";
  if (!(await bcrypt.compare(senha, empresa.senhaHash))) return "Senha da empresa incorreta.";
  try {
    await db.empresa.update({ where: { id: empresa.id }, data: { nome: n, email: e } });
  } catch (err) {
    if ((err as { code?: string }).code === "P2002") return "Já existe uma empresa com esse e-mail.";
    throw err;
  }
  refresh();
}

export async function trocarSenha(atual: string, nova: string): Promise<string | undefined> {
  const empresa = await empresaAtual();
  if (!(await bcrypt.compare(atual, empresa.senhaHash))) return "Senha atual incorreta.";
  const fraca = erroSenha(nova);
  if (fraca) return fraca;
  await db.empresa.update({ where: { id: empresa.id }, data: { senhaHash: await bcrypt.hash(nova, 10) } });
}
