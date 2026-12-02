"use client";

import { toast } from "sonner";

/** Desmarca o checkbox que passaria do limite de candidatos do plano na comparação. */
export function LimiteSelecao({ limite, className, children }: { limite: number; className?: string; children: React.ReactNode }) {
  return (
    <div
      className={className}
      onChange={(e) => {
        const alvo = e.target as HTMLInputElement;
        if (alvo.name !== "c" || !alvo.checked) return;
        if (e.currentTarget.querySelectorAll('input[name="c"]:checked').length > limite) {
          alvo.checked = false;
          toast.error(`Seu plano compara até ${limite} candidatos por vez.`);
        }
      }}
    >
      {children}
    </div>
  );
}
