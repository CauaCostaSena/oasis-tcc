"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Paperclip, Pencil, Plus, Trash2, UserMinus } from "lucide-react";
import { toast } from "sonner";
import {
  adicionarAoPortfolio, adicionarNota, atualizarResultado, criarPortfolio, editarPortfolio, excluirContato, excluirNota,
  excluirPortfolio, registrarContato, removerDoPortfolio, salvarContatoCandidato,
} from "@/app/actions/portfolios";
import { CANAIS, CORES_PORTFOLIO, RESULTADOS } from "@/lib/visibilidade";

/** Roda a ação do servidor e mostra o toast; `ok` vazio = sem toast de sucesso. */
function useAcao() {
  const [pendente, iniciar] = useTransition();
  const rodar = (acao: () => Promise<string | undefined>, ok: string, depois?: () => void) =>
    iniciar(async () => {
      const erro = await acao();
      if (erro) return void toast.error(erro);
      if (ok) toast.success(ok);
      depois?.();
    });
  return [pendente, rodar] as const;
}

/** Capa de vidro do portfólio (parada, sem brilho). Clicar abre a página dele. */
export function CapaPortfolio({ id, nome, cor, total, pasta }: { id: number; nome: string; cor: string; total: number; pasta: string }) {
  return (
    <Link href={`/portfolios/${id}`} className="portfolio-capa" style={{ "--cor": cor } as React.CSSProperties} aria-label={`Abrir portfólio ${nome}`}>
      <span className="portfolio-frente">
        <Paperclip size={18} className="-ml-1 -mt-2 opacity-80" aria-hidden />
        <span className="portfolio-rotulo mt-auto">Portfólio</span>
        <span className="display mt-1 line-clamp-3 break-words text-lg font-bold leading-tight">{nome}</span>
        <span className="mt-2 font-mono text-xs opacity-80">
          {total} {total === 1 ? "candidato" : "candidatos"}
        </span>
        <span className="mt-auto truncate border-t border-white/20 pt-2 text-[11px] opacity-75">Pasta {pasta}</span>
      </span>
      <span className="portfolio-clipe" aria-hidden />
    </Link>
  );
}

function EscolhaCor({ inicial }: { inicial: string }) {
  return (
    <fieldset>
      <legend className="rotulo mb-2">Cor</legend>
      <div className="flex flex-wrap gap-3">
        {CORES_PORTFOLIO.map((c, i) => (
          <label key={c} className="cor-opcao" style={{ "--cor": c } as React.CSSProperties}>
            <input type="radio" name="cor" value={c} defaultChecked={c === inicial} aria-label={`Cor ${i + 1}`} />
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Botão + pop-up para criar um portfólio com candidatos da pasta. */
export function NovoPortfolio({ pastaId, candidatos }: { pastaId: number; candidatos: { login: string; nome: string | null }[] }) {
  const ref = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  const [chave, setChave] = useState(0);

  return (
    <>
      <button
        onClick={() => {
          setChave((k) => k + 1);
          ref.current?.showModal();
        }}
        className="flex aspect-[3/4] w-full flex-col items-center justify-center gap-2 rounded-[0.75rem] border-2 border-dashed border-border text-sm font-semibold text-muted transition-colors hover:border-primary hover:text-primary"
      >
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-soft text-primary">
          <Plus size={20} />
        </span>
        Novo portfólio
      </button>
      <dialog ref={ref} className="popup" aria-label="Novo portfólio">
        <form
          key={chave}
          className="space-y-4 overflow-y-auto p-6"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            iniciar(async () => {
              const r = await criarPortfolio(pastaId, String(f.get("nome")), String(f.get("cor")), f.getAll("c").map(String));
              if ("erro" in r) return void toast.error(r.erro);
              toast.success("Portfólio criado.");
              ref.current?.close();
              router.push(`/portfolios/${r.id}`);
            });
          }}
        >
          <h2 className="text-lg font-bold">Novo portfólio</h2>
          <label className="block">
            <span className="rotulo">Nome</span>
            <input name="nome" maxLength={40} autoFocus required placeholder="Ex.: Back-end sênior" className="field mt-1" />
          </label>
          <EscolhaCor inicial={CORES_PORTFOLIO[0]} />
          <fieldset>
            <legend className="rotulo mb-1">Candidatos (favoritos desta pasta)</legend>
            {candidatos.length === 0 ? (
              <p className="text-sm text-muted">A pasta está vazia. Mova favoritos para cá antes de criar o portfólio.</p>
            ) : (
              <ul className="grid gap-1 sm:grid-cols-2">
                {candidatos.map((c) => (
                  <li key={c.login}>
                    <label className="flex min-h-9 cursor-pointer items-center gap-2 text-sm">
                      <input type="checkbox" name="c" value={c.login} className="h-4 w-4 accent-[var(--primary)]" />
                      <span className="truncate">{c.nome ?? c.login} <span className="text-muted">@{c.login}</span></span>
                    </label>
                  </li>
                ))}
              </ul>
            )}
          </fieldset>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => ref.current?.close()} className="btn btn-ghost">
              Cancelar
            </button>
            <button disabled={pendente || candidatos.length === 0} className="btn btn-primary">
              {pendente ? "Criando..." : "Criar portfólio"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}

/** Editar nome/cor e excluir o portfólio. */
export function AcoesPortfolio({ id, nome, cor, pastaId, podeExcluir }: { id: number; nome: string; cor: string; pastaId: number; podeExcluir: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [pendente, rodar] = useAcao();
  const [confirmar, setConfirmar] = useState(false);

  return (
    <div className="flex flex-wrap gap-2">
      <button onClick={() => ref.current?.showModal()} className="btn btn-outline">
        <Pencil size={16} /> Editar
      </button>
      {podeExcluir && (
        <button
          disabled={pendente}
          onBlur={() => setConfirmar(false)}
          onClick={() => {
            if (!confirmar) return setConfirmar(true);
            rodar(() => excluirPortfolio(id), "Portfólio excluído.", () => router.push(`/favoritos?pasta=${pastaId}`));
          }}
          className={`btn btn-ghost btn-perigo ${confirmar ? "!bg-danger-soft !text-danger" : ""}`}
        >
          <Trash2 size={16} /> {confirmar ? "Clique para confirmar" : "Excluir"}
        </button>
      )}
      <dialog ref={ref} className="popup" aria-label="Editar portfólio">
        <form
          className="space-y-4 p-6"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            rodar(() => editarPortfolio(id, String(f.get("nome")), String(f.get("cor"))), "Portfólio atualizado.", () => ref.current?.close());
          }}
        >
          <h2 className="text-lg font-bold">Editar portfólio</h2>
          <label className="block">
            <span className="rotulo">Nome</span>
            <input name="nome" maxLength={40} required defaultValue={nome} className="field mt-1" />
          </label>
          <EscolhaCor inicial={cor} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => ref.current?.close()} className="btn btn-ghost">
              Cancelar
            </button>
            <button disabled={pendente} className="btn btn-primary">
              {pendente ? "Salvando..." : "Salvar"}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}

export function AdicionarCandidato({ id, opcoes }: { id: number; opcoes: string[] }) {
  const [pendente, rodar] = useAcao();
  if (opcoes.length === 0) return <p className="text-sm text-muted">Todos os favoritos da empresa já estão neste portfólio.</p>;
  return (
    <form
      className="flex flex-wrap items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        const login = String(new FormData(e.currentTarget).get("login"));
        rodar(() => adicionarAoPortfolio(id, login), `@${login} entrou no portfólio.`);
      }}
    >
      <select name="login" required aria-label="Favorito para adicionar" className="field !w-56">
        {opcoes.map((l) => (
          <option key={l} value={l}>
            @{l}
          </option>
        ))}
      </select>
      <button disabled={pendente} className="btn btn-outline">
        <Plus size={16} /> Adicionar favorito
      </button>
    </form>
  );
}

export function RemoverCandidato({ id, login }: { id: number; login: string }) {
  const [pendente, rodar] = useAcao();
  return (
    <button disabled={pendente} onClick={() => rodar(() => removerDoPortfolio(id, login), `@${login} saiu do portfólio.`)} className="btn btn-ghost btn-perigo !px-3 text-sm">
      <UserMinus size={16} /> Tirar
    </button>
  );
}

/** Telefone, LinkedIn e outro contato preenchidos pelo recrutador. */
export function FormContatosCandidato({ login, atual }: { login: string; atual: { telefone: string; linkedin: string; outro: string } }) {
  const [pendente, rodar] = useAcao();
  return (
    <form
      className="mt-3 grid gap-2 sm:grid-cols-3"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        rodar(
          () => salvarContatoCandidato(login, { telefone: String(f.get("telefone")), linkedin: String(f.get("linkedin")), outro: String(f.get("outro")) }),
          "Contatos salvos.",
        );
      }}
    >
      <input name="telefone" defaultValue={atual.telefone} inputMode="tel" maxLength={25} placeholder="Telefone" aria-label={`Telefone de @${login}`} className="field" />
      <input name="linkedin" defaultValue={atual.linkedin} type="url" maxLength={200} placeholder="https://linkedin.com/in/..." aria-label={`LinkedIn de @${login}`} className="field" />
      <input name="outro" defaultValue={atual.outro} maxLength={200} placeholder="Outro (Discord, site...)" aria-label={`Outro contato de @${login}`} className="field" />
      <button disabled={pendente} className="btn btn-outline sm:col-span-3 sm:justify-self-start">
        {pendente ? "Salvando..." : "Salvar contatos"}
      </button>
    </form>
  );
}

const TIPOS_NOTA = { nota: "Anotação", positivo: "Ponto positivo", negativo: "Ponto negativo" } as const;

export function FormNota({ id, candidatos }: { id: number; candidatos: string[] }) {
  const [pendente, rodar] = useAcao();
  const form = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={form}
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const login = String(f.get("login"));
        rodar(() => adicionarNota(id, String(f.get("tipo")), String(f.get("texto")), login || null), "Anotação salva.", () => form.current?.reset());
      }}
    >
      <div className="grid gap-2 sm:grid-cols-2">
        <label>
          <span className="rotulo">Tipo</span>
          <select name="tipo" className="field mt-1">
            {Object.entries(TIPOS_NOTA).map(([v, r]) => (
              <option key={v} value={v}>
                {r}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="rotulo">Sobre</span>
          <select name="login" className="field mt-1">
            <option value="">O portfólio todo</option>
            {candidatos.map((l) => (
              <option key={l} value={l}>
                @{l}
              </option>
            ))}
          </select>
        </label>
      </div>
      <textarea name="texto" rows={3} maxLength={2000} required placeholder="O que você observou?" aria-label="Texto da anotação" className="field" />
      <button disabled={pendente} className="btn btn-primary">
        {pendente ? "Salvando..." : "Salvar anotação"}
      </button>
    </form>
  );
}

export function BotaoExcluirNota({ id }: { id: number }) {
  const [pendente, rodar] = useAcao();
  return (
    <button disabled={pendente} onClick={() => rodar(() => excluirNota(id), "Anotação excluída.")} aria-label="Excluir anotação" className="btn btn-ghost btn-icone !h-8 !min-h-8 !w-8 hover:!bg-danger-soft hover:!text-danger">
      <Trash2 size={14} />
    </button>
  );
}

export function FormContato({ portfolioId, candidatos }: { portfolioId: number | null; candidatos: string[] }) {
  const [pendente, rodar] = useAcao();
  const form = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={form}
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        rodar(
          () =>
            registrarContato({
              login: String(f.get("login")),
              canal: String(f.get("canal")),
              resultado: String(f.get("resultado")),
              observacao: String(f.get("observacao")),
              portfolioId,
            }),
          "Tentativa de contato registrada.",
          () => form.current?.reset(),
        );
      }}
    >
      <div className="grid gap-2 sm:grid-cols-3">
        <label>
          <span className="rotulo">Candidato</span>
          <select name="login" required className="field mt-1">
            {candidatos.map((l) => (
              <option key={l} value={l}>
                @{l}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="rotulo">Canal</span>
          <select name="canal" className="field mt-1">
            {Object.entries(CANAIS).map(([v, r]) => (
              <option key={v} value={v}>
                {r}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="rotulo">Resultado</span>
          <select name="resultado" className="field mt-1">
            {Object.entries(RESULTADOS).map(([v, r]) => (
              <option key={v} value={v}>
                {r}
              </option>
            ))}
          </select>
        </label>
      </div>
      <textarea name="observacao" rows={2} maxLength={2000} placeholder="Observação (opcional)" aria-label="Observação do contato" className="field" />
      <button disabled={pendente || candidatos.length === 0} className="btn btn-primary">
        {pendente ? "Registrando..." : "Registrar contato"}
      </button>
    </form>
  );
}

export function SeletorResultado({ id, atual }: { id: number; atual: string }) {
  const [pendente, rodar] = useAcao();
  return (
    <select
      value={atual}
      disabled={pendente}
      aria-label="Resultado do contato"
      onChange={(e) => rodar(() => atualizarResultado(id, e.target.value), "Resultado atualizado.")}
      className="field !w-auto !py-1.5 text-sm"
    >
      {Object.entries(RESULTADOS).map(([v, r]) => (
        <option key={v} value={v}>
          {r}
        </option>
      ))}
    </select>
  );
}

export function BotaoExcluirContato({ id }: { id: number }) {
  const [pendente, rodar] = useAcao();
  return (
    <button disabled={pendente} onClick={() => rodar(() => excluirContato(id), "Contato excluído.")} aria-label="Excluir registro de contato" className="btn btn-ghost btn-icone !h-8 !min-h-8 !w-8 hover:!bg-danger-soft hover:!text-danger">
      <Trash2 size={14} />
    </button>
  );
}
