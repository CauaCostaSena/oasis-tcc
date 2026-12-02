// Regras da senha da empresa. Sem "server-only": o medidor do navegador e o servidor usam as mesmas.

export const REGRAS_SENHA = [
  { id: "tamanho", texto: "Pelo menos 8 caracteres", ok: (s: string) => s.length >= 8 },
  { id: "maiuscula", texto: "Uma letra maiúscula", ok: (s: string) => /\p{Lu}/u.test(s) },
  { id: "minuscula", texto: "Uma letra minúscula", ok: (s: string) => /\p{Ll}/u.test(s) },
  { id: "numero", texto: "Um número", ok: (s: string) => /\d/.test(s) },
  { id: "simbolo", texto: "Um símbolo (ex.: ! @ # ?)", ok: (s: string) => /[^\p{L}\d\s]/u.test(s) },
] as const;

export type Forca = "fraca" | "media" | "forte";

/** Quantas regras a senha cumpre vira a força: até 2 fraca, 3 ou 4 média, todas forte. */
export function forcaSenha(s: string): { cumpridas: number; forca: Forca; faltam: string[] } {
  const faltam = REGRAS_SENHA.filter((r) => !r.ok(s)).map((r) => r.texto);
  const cumpridas = REGRAS_SENHA.length - faltam.length;
  return { cumpridas, forca: cumpridas === REGRAS_SENHA.length ? "forte" : cumpridas >= 3 ? "media" : "fraca", faltam };
}

/** Mensagem de erro para o servidor, ou undefined se a senha cumpre todas as regras. */
export function erroSenha(s: string): string | undefined {
  const { faltam } = forcaSenha(s);
  if (s.length > 72) return "A senha pode ter até 72 caracteres."; // limite do bcrypt
  if (faltam.length) return `A senha precisa de: ${faltam.map((f) => f.toLowerCase()).join(", ")}.`;
}
