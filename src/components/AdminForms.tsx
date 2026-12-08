"use client";

import { useActionState, useEffect, useRef, useState } from "react";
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
} from "@/app/actions/admin";
import { reais } from "@/lib/planos";
import { campo, useAcao } from "./Configuracoes";
import EscolhaPlano from "./EscolhaPlano";
import { Pendente } from "./Carregando";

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
  ["boleto", "Boleto", FileText],
  ["pix", "Pix", QrCode],
] as const;

// Código de exemplo, só para a tela parecer real; não é um código Pix ou boleto válido.
const PIX_EXEMPLO = "00020126580014BR.GOV.BCB.PIX0136oasis-simulacao-0000-0000-000000005204000053039865802BR5905OASIS6008SALVADOR";
const BOLETO_EXEMPLO = "00190.00009 01234.567890 12345.678901 1 00000000000000";

export function FormPagamento({ plano, periodo, valor }: { plano: string; periodo: string; valor: number }) {
  const [estado, acao, pendente] = useActionState(pagar, undefined);
  const [metodo, setMetodo] = useState<(typeof METODOS)[number][0]>("cartao");
  useEffect(() => {
    if (estado?.erro) toast.error(estado.erro);
  }, [estado]);

  return (
    <form action={acao} className="space-y-5">
      <input type="hidden" name="plano" value={plano} />
      <input type="hidden" name="periodo" value={periodo} />
      <fieldset>
        <legend className="block text-sm font-medium">Forma de pagamento</legend>
        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
          {METODOS.map(([m, rotulo, Icone]) => (
            <label key={m} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-border px-3 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary-soft">
              <input type="radio" name="metodo" value={m} checked={metodo === m} onChange={() => setMetodo(m)} className="radio" />
              <Icone size={16} /> {rotulo}
            </label>
          ))}
        </div>
      </fieldset>

      {metodo === "cartao" && (
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm font-medium sm:col-span-2">
            Número do cartão
            <input name="numero" required inputMode="numeric" autoComplete="off" placeholder="0000 0000 0000 0000" maxLength={23} className="field mt-1 font-mono" />
          </label>
          <label className="block text-sm font-medium sm:col-span-2">
            Nome impresso no cartão
            <input name="titular" required minLength={3} autoComplete="off" className="field mt-1" />
          </label>
          <label className="block text-sm font-medium">
            Validade
            <input name="validade" required placeholder="MM/AA" pattern="\d{2}/\d{2}" title="Use MM/AA, por exemplo 08/29." maxLength={5} autoComplete="off" className="field mt-1 font-mono" />
          </label>
          <label className="block text-sm font-medium">
            CVV
            <input name="cvv" required inputMode="numeric" pattern="\d{3,4}" title="3 ou 4 números." maxLength={4} autoComplete="off" className="field mt-1 font-mono" />
          </label>
        </div>
      )}
      {metodo === "boleto" && (
        <div className="card bg-surface-2 p-4 text-sm">
          <p className="text-muted">Linha digitável (exemplo)</p>
          <p className="num mt-1 break-all font-mono">{BOLETO_EXEMPLO}</p>
          <p className="mt-2 text-xs text-muted">Numa cobrança real o plano começaria quando o banco confirmasse o pagamento.</p>
        </div>
      )}
      {metodo === "pix" && (
        <div className="card bg-surface-2 p-4 text-sm">
          <p className="text-muted">Pix copia e cola (exemplo)</p>
          <p className="num mt-1 break-all font-mono text-xs">{PIX_EXEMPLO}</p>
        </div>
      )}

      {estado?.erro && (
        <p role="alert" className="alerta">
          {estado.erro}
        </p>
      )}
      <button disabled={pendente} className="btn btn-primary w-full !min-h-11">
        {pendente ? <Pendente texto="Processando" /> : `Simular pagamento de ${reais(valor)}`}
      </button>
    </form>
  );
}
