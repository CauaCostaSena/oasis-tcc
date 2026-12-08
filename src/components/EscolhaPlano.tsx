"use client";

import { useState } from "react";
import { PLANOS, precoCentavos, reais, type NomePlano, type Periodo } from "@/lib/planos";

/** Rádios de plano e período para formulários (cadastro e troca de plano). Os dois são obrigatórios. */
export default function EscolhaPlano({ plano, periodo }: { plano?: string; periodo?: string }) {
  const [per, setPer] = useState<Periodo>(periodo === "anual" ? "anual" : "mensal");
  return (
    <fieldset>
      <legend className="block text-sm font-medium">
        Plano <span aria-hidden className="text-danger">*</span>
      </legend>
      <div role="radiogroup" aria-label="Cobrança" className="mt-2 flex gap-2">
        {(["mensal", "anual"] as const).map((p) => (
          <label key={p} className="flex min-h-10 flex-1 cursor-pointer items-center gap-2 rounded-xl border border-border px-3 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary-soft">
            <input type="radio" name="periodo" value={p} className="radio" checked={per === p} onChange={() => setPer(p)} />
            {p === "mensal" ? "Mensal" : "Anual · 20% off"}
          </label>
        ))}
      </div>
      <div className="lista-escolha mt-2 !max-h-none">
        {(Object.keys(PLANOS) as NomePlano[]).map((nome) => {
          const valor = precoCentavos(nome, per);
          return (
            <label key={nome} className="!items-start">
              <input type="radio" name="plano" value={nome} required defaultChecked={plano === nome} className="radio mt-0.5" />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold">{nome}</span>
                  <span className="num font-mono text-sm">
                    {valor === 0 ? "Grátis" : `${reais(valor)}${per === "anual" ? "/ano" : "/mês"}`}
                  </span>
                </span>
                <span className="mt-0.5 block text-xs text-muted">{PLANOS[nome].itens.slice(0, 3).join(" · ")}</span>
              </span>
            </label>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-muted">Planos pagos vão para a tela de pagamento (simulação: nada é cobrado).</p>
    </fieldset>
  );
}
