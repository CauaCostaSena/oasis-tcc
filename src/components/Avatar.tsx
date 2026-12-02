import Image from "next/image";

export type RecrutadorAvatar = { id: number; nome: string; fotoEm: Date | null };

/** Foto do recrutador ou, sem foto, a inicial do nome. A data da foto vai na URL para trocar na hora. */
export default function Avatar({ r, tamanho = 32 }: { r: RecrutadorAvatar; tamanho?: number }) {
  return (
    <span className="avatar" style={{ width: tamanho, height: tamanho, fontSize: Math.round(tamanho * 0.42) }} aria-hidden>
      {r.fotoEm ? (
        <Image src={`/api/recrutadores/${r.id}/foto?v=${r.fotoEm.getTime()}`} alt="" width={tamanho} height={tamanho} unoptimized />
      ) : (
        r.nome[0]?.toUpperCase()
      )}
    </span>
  );
}

/** Linha "Resultado mudado por X" quando quem mudou não foi quem registrou o contato. */
export function AlteradoPor({ c }: { c: { recrutadorId: number | null; alteradoPorId: number | null; alteradoPor: RecrutadorAvatar | null; atualizadoEm: Date } }) {
  if (!c.alteradoPor || c.alteradoPorId === c.recrutadorId) return null;
  return (
    <span className="flex basis-full items-center gap-1.5 text-xs text-muted">
      <Avatar r={c.alteradoPor} tamanho={20} />
      Resultado mudado por <span className="font-semibold text-foreground">{c.alteradoPor.nome}</span> em{" "}
      {c.atualizadoEm.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}
    </span>
  );
}
