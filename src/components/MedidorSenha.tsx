"use client";

import { X } from "lucide-react";
import { forcaSenha, REGRAS_SENHA } from "@/lib/senha";

const ROTULO = { fraca: "Fraca", media: "Média", forte: "Forte" } as const;

/**
 * Barra de força + regras. Antes de digitar, as regras aparecem em cinza; depois, as que faltam
 * ficam em vermelho (com um X, para não depender só da cor) e as cumpridas somem.
 */
export default function MedidorSenha({ senha, id }: { senha: string; id: string }) {
  const { cumpridas, forca } = forcaSenha(senha);
  const digitou = senha.length > 0;
  const pendentes = REGRAS_SENHA.filter((r) => !digitou || !r.ok(senha));

  return (
    <div id={id} className="mt-2">
      <div className="flex items-center gap-3">
        <div className="medidor-senha flex-1" data-forca={digitou ? forca : undefined} aria-hidden>
          {REGRAS_SENHA.map((r, i) => (
            <span key={r.id} data-cheio={digitou && i < cumpridas ? "" : undefined} />
          ))}
        </div>
        <p className="w-28 text-right text-xs font-semibold" aria-live="polite">
          {digitou ? `Senha ${ROTULO[forca].toLowerCase()}` : ""}
        </p>
      </div>
      {pendentes.length > 0 && (
        <ul className="mt-2 space-y-1 text-xs" aria-label="Requisitos que faltam">
          {pendentes.map((r) => (
            <li key={r.id} className={`flex items-center gap-1.5 ${digitou ? "font-medium text-danger" : "text-muted"}`}>
              {digitou ? <X size={12} aria-hidden /> : <span aria-hidden className="h-1 w-1 rounded-full bg-current" />}
              {r.texto}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
