"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CreditCard, FileText, QrCode, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  agendarPlano,
  criarRecrutador,
  definirPin,
  excluirRecrutador,
  pagar,
  renomearRecrutador,
  salvarEmailAdmin,
  type DadosPagamento,
} from "@/app/actions/admin";
import { reais } from "@/lib/planos";
import { campo, useAcao } from "./Configuracoes";
import EscolhaPlano from "./EscolhaPlano";
import { Pendente } from "./Carregando";
import PagamentoPix from "./PagamentoPix";
import { LiquidCheckout } from "./ui/liquid-glass-checkout";

const PIN = { type: "password", inputMode: "numeric", pattern: "\\d{4}", title: "O PIN tem 4 números.", maxLength: 4, autoComplete: "off" } as const;

export function NovoRecrutador() {
  const { pendente, rodar } = useAcao();
  return (
    <form
      className="grid gap-3 sm:grid-cols-[1fr_12rem_auto] sm:items-end"
      onSubmit={(e) => {
        e.preventDefault();
        const f = e.currentTarget;
        const [nome, pin] = [campo(f, "nome"), campo(f, "pin")];
        rodar(() => criarRecrutador(nome, pin), `${nome.trim()} foi criado.`, () => f.reset());
      }}
    >
      <label className="block text-sm font-medium">
        Nome
        <input name="nome" required minLength={2} maxLength={40} className="field mt-1" />
      </label>
      <label className="block text-sm font-medium">
        PIN (4 números)
        <input name="pin" required {...PIN} className="field mt-1" />
      </label>
      <button disabled={pendente} className="btn btn-primary">
        {pendente ? <Pendente texto="Criando" /> : "Criar recrutador"}
      </button>
    </form>
  );
}

/** Linha de um recrutador: renomear, definir PIN novo e excluir (com confirmação). */
export function LinhaRecrutador({ id, nome }: { id: number; nome: string }) {
  const { pendente, rodar } = useAcao();
  const dialogo = useRef<HTMLDialogElement>(null);
  return (
    <div className="grid gap-3 border-b border-border py-4 last:border-0 lg:grid-cols-[1fr_1fr_auto] lg:items-end">
      <form
        className="flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const n = campo(e.currentTarget, "nome");
          rodar(() => renomearRecrutador(id, n), "Nome atualizado.");
        }}
      >
        <label className="block min-w-0 flex-1 text-sm font-medium">
          Nome
          <input name="nome" defaultValue={nome} required minLength={2} maxLength={40} className="field mt-1" />
        </label>
        <button disabled={pendente} className="btn btn-outline">Salvar</button>
      </form>
      <form
        className="flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const f = e.currentTarget;
          const pin = campo(f, "pin");
          rodar(() => definirPin(id, pin), `PIN de ${nome} trocado.`, () => f.reset());
        }}
      >
        <label className="block min-w-0 flex-1 text-sm font-medium">
          Novo PIN
          <input name="pin" required {...PIN} className="field mt-1" />
        </label>
        <button disabled={pendente} className="btn btn-outline">Trocar PIN</button>
      </form>
      <button type="button" disabled={pendente} onClick={() => dialogo.current?.showModal()} className="btn btn-ghost btn-perigo justify-self-start">
        <Trash2 size={16} /> Excluir
      </button>
      <dialog ref={dialogo} className="popup" style={{ width: "min(28rem, calc(100vw - 2rem))" }}>
        <div className="p-6">
        <h3 className="text-lg font-bold">Excluir {nome}?</h3>
        <p className="mt-2 text-sm text-muted">
          O perfil deixa de existir e ninguém mais entra com ele. As buscas, os candidatos salvos e os contatos que {nome} registrou continuam na empresa, sem o
          nome do autor. Não dá para desfazer.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={() => dialogo.current?.close()} className="btn btn-ghost">Cancelar</button>
          <button
            type="button"
            onClick={() => {
              dialogo.current?.close();
              rodar(() => excluirRecrutador(id), `${nome} foi excluído.`);
            }}
            className="btn btn-outline btn-perigo"
          >
            Excluir perfil
          </button>
        </div>
        </div>
      </dialog>
    </div>
  );
}

export function FormEmailAdmin({ email }: { email: string }) {
  const { pendente, rodar } = useAcao();
  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        const f = e.currentTarget;
        const [m, s] = [campo(f, "email"), campo(f, "senha")];
        rodar(() => salvarEmailAdmin(m, s), "E-mail do administrador atualizado.", () => {
          (f.elements.namedItem("senha") as HTMLInputElement).value = "";
        });
      }}
    >
      <label className="block text-sm font-medium">
        E-mail do administrador
        <input name="email" type="email" defaultValue={email} required autoComplete="email" className="field mt-1" />
      </label>
      <label className="block text-sm font-medium">
        Senha do administrador, para confirmar
        <input name="senha" type="password" required autoComplete="current-password" className="field mt-1" />
      </label>
      <div className="sm:col-span-2">
        <button disabled={pendente} className="btn btn-primary">Salvar e-mail</button>
      </div>
    </form>
  );
}

/** Troca agendada para o fim do período pago (Gratuito = cancelar). */
export function AgendarPlano({ plano, periodo }: { plano: string; periodo: string }) {
  const { pendente, rodar } = useAcao();
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const f = e.currentTarget;
        const [p, per] = [campo(f, "plano"), campo(f, "periodo")];
        rodar(() => agendarPlano(p, per), "Escolha salva para o fim do período.");
      }}
    >
      <EscolhaPlano plano={plano} periodo={periodo} />
      <button disabled={pendente} className="btn btn-primary">Salvar para o próximo período</button>
    </form>
  );
}

const METODOS = [
  ["cartao", "Cartão", CreditCard],
  ["pix", "Pix", QrCode],
  ["boleto", "Boleto", FileText],
] as const;

/** Tema atual do site (data-tema no <html>), para o checkout do cartão acompanhar claro/escuro. */
function useTom(): "light" | "dark" {
  const [claro, setClaro] = useState(false);
  useEffect(() => {
    const html = document.documentElement;
    const ler = () => setClaro(html.dataset.tema === "claro");
    ler();
    const o = new MutationObserver(ler);
    o.observe(html, { attributes: true, attributeFilter: ["data-tema"] });
    return () => o.disconnect();
  }, []);
  return claro ? "light" : "dark";
}

export function FormPagamento({ plano, periodo, valor }: { plano: string; periodo: string; valor: number }) {
  const router = useRouter();
  const tom = useTom();
  const [metodo, setMetodo] = useState<(typeof METODOS)[number][0]>("cartao");
  const [pendente, setPendente] = useState(false);

  /** Manda para o servidor; erro vira exceção (a tela mostra "recusado"), sucesso vai para o plano depois da animação. */
  const concluir = async (extra: Partial<DadosPagamento> = {}) => {
    const erro = await pagar({ plano, periodo, metodo, ...extra });
    if (erro) throw new Error(erro);
    setTimeout(() => router.push("/admin/plano?pago=1"), 1600);
  };

  return (
    <div className="space-y-6">
      <div role="radiogroup" aria-label="Forma de pagamento" className="grid grid-cols-3 gap-2">
        {METODOS.map(([m, rotulo, Icone]) => (
          <label key={m} className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-border px-3 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary-soft has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary">
            <input type="radio" name="metodo" value={m} checked={metodo === m} onChange={() => setMetodo(m)} className="sr-only" />
            <Icone size={16} /> {rotulo}
          </label>
        ))}
      </div>

      {metodo === "cartao" && (
        <LiquidCheckout
          amount={valor / 100}
          merchant={`Oásis · ${plano}`}
          tone={tom}
          note="Simulação · use o cartão de teste 4242 4242 4242 4242"
          onPay={(c) => concluir({ numero: c.number, titular: c.name, validade: c.expiry, cvv: c.cvc })}
        />
      )}
      {metodo === "pix" && <PagamentoPix valor={valor} onPagar={concluir} />}
      {metodo === "boleto" && (
        <div className="space-y-4">
          <p className="text-sm text-muted">Na simulação o boleto não é gerado: ao confirmar, o plano começa na hora.</p>
          <button
            type="button"
            disabled={pendente}
            onClick={async () => {
              setPendente(true);
              try {
                await concluir();
              } catch (e) {
                toast.error((e as Error).message);
                setPendente(false);
              }
            }}
            className="btn btn-primary w-full !min-h-11"
          >
            {pendente ? <Pendente texto="Processando" /> : `Simular pagamento de ${reais(valor)}`}
          </button>
        </div>
      )}
    </div>
  );
}
