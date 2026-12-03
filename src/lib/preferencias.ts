import "server-only";
import { db } from "./db";
import { normalizar } from "./filtros";
import { podeVerPasta } from "./visibilidade";

/** Filtros personalizados do recrutador, já validados (o JSON do banco passa pelo mesmo filtro da URL). */
export async function filtrosSalvos(recrutadorId: number) {
  const lista = await db.filtroSalvo.findMany({ where: { recrutadorId }, orderBy: { criadoEm: "asc" } });
  return lista.map((s) => ({ id: s.id, nome: s.nome, filtros: normalizar(s.filtros as Record<string, unknown>) }));
}

/** De quem é cada favorito e em que pastas está: usado para avisar "já salvo". Pasta que o recrutador não vê não tem o nome mostrado. */
export async function favoritosDe(empresaId: number, recrutadorId: number, logins: string[]) {
  const favs = await db.favorito.findMany({
    where: { empresaId, githubLogin: { in: logins } },
    include: { pastas: { include: { pasta: { include: { membros: true } } } }, recrutador: { select: { nome: true } } },
  });
  return new Map(
    favs.map((f) => {
      const nomes = f.pastas.filter((l) => podeVerPasta(l.pasta, recrutadorId)).map((l) => `“${l.pasta.nome}”`);
      const onde = nomes.length === 1 ? `na pasta ${nomes[0]}` : nomes.length ? `nas pastas ${nomes.join(", ")}` : "nos favoritos";
      return [f.githubLogin, `Já salvo ${onde}${f.recrutador ? ` por ${f.recrutador.nome}` : ""}`];
    }),
  );
}
