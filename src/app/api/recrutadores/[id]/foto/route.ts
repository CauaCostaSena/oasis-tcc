import { db } from "@/lib/db";
import { empresaIdAtual } from "@/lib/session";

/** Foto de um recrutador; só para quem está logado na mesma empresa. A URL muda (?v=) quando a foto muda. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const empresaId = await empresaIdAtual();
  if (!empresaId || !Number.isInteger(id)) return new Response(null, { status: 404 });

  const foto = await db.fotoRecrutador.findFirst({ where: { recrutadorId: id, recrutador: { empresaId } } });
  const partes = foto?.dados.match(/^data:(image\/(?:png|jpeg|webp));base64,(.+)$/);
  if (!partes) return new Response(null, { status: 404 });

  return new Response(Buffer.from(partes[2], "base64"), {
    headers: {
      "Content-Type": partes[1],
      "Cache-Control": "private, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
