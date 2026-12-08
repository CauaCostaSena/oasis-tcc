"use client";

import { useRef, useState, useSyncExternalStore, useTransition } from "react";
import { Camera, Monitor, Moon, Sun, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { criarAcessoAdmin, salvarAvisos, salvarFoto, salvarNome, trocarPin } from "@/app/actions/configuracoes";
import { erroSenha } from "@/lib/senha";
import { aplicarTema, modoSalvo, type ModoTema } from "@/lib/tema";
import Avatar, { type RecrutadorAvatar } from "./Avatar";
import { Switch } from "./Controles";
import MedidorSenha from "./MedidorSenha";

export function useAcao() {
  const [pendente, iniciar] = useTransition();
  const rodar = (acao: () => Promise<string | undefined>, ok: string, depois?: () => void) =>
    iniciar(async () => {
      const erro = await acao();
      if (erro) return void toast.error(erro);
      toast.success(ok);
      depois?.();
    });
  return { pendente, rodar };
}

export const campo = (f: HTMLFormElement, k: string) => String(new FormData(f).get(k) ?? "");

export function FormNome({ nome }: { nome: string }) {
  const { pendente, rodar } = useAcao();
  return (
    <form
      className="flex flex-wrap items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        const n = campo(e.currentTarget, "nome");
        rodar(() => salvarNome(n), "Nome atualizado.");
      }}
    >
      <label className="block min-w-0 flex-1 text-sm font-medium">
        Seu nome
        <input name="nome" defaultValue={nome} required minLength={2} maxLength={40} className="field mt-1" />
      </label>
      <button disabled={pendente} className="btn btn-primary">
        Salvar
      </button>
    </form>
  );
}

/** Reduz para 256 x 256 (corte central) no navegador: a foto chega pequena ao banco. */
function reduzir(arquivo: File): Promise<string> {
  return new Promise((ok, falha) => {
    const img = new Image();
    const url = URL.createObjectURL(arquivo);
    img.onload = () => {
      const lado = Math.min(img.width, img.height);
      const c = document.createElement("canvas");
      c.width = c.height = 256;
      c.getContext("2d")!.drawImage(img, (img.width - lado) / 2, (img.height - lado) / 2, lado, lado, 0, 0, 256, 256);
      URL.revokeObjectURL(url);
      const webp = c.toDataURL("image/webp", 0.85);
      ok(webp.startsWith("data:image/webp") ? webp : c.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      falha(new Error("imagem inválida"));
    };
    img.src = url;
  });
}

export function FormFoto({ r }: { r: RecrutadorAvatar }) {
  const { pendente, rodar } = useAcao();
  const entrada = useRef<HTMLInputElement>(null);
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Avatar r={r} tamanho={72} />
      <div className="flex flex-wrap gap-2">
        <input
          ref={entrada}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="sr-only"
          aria-label="Escolher foto de perfil"
          onChange={async (e) => {
            const arq = e.currentTarget.files?.[0];
            e.currentTarget.value = "";
            if (!arq) return;
            if (!["image/png", "image/jpeg", "image/webp"].includes(arq.type)) return void toast.error("Use uma imagem PNG, JPG ou WebP.");
            if (arq.size > 2 * 1024 * 1024) return void toast.error("A imagem pode ter até 2 MB.");
            let dados: string;
            try {
              dados = await reduzir(arq);
            } catch {
              return void toast.error("Não foi possível ler essa imagem.");
            }
            rodar(() => salvarFoto(dados), "Foto atualizada.");
          }}
        />
        <button type="button" disabled={pendente} onClick={() => entrada.current?.click()} className="btn btn-outline">
          <Camera size={16} /> {r.fotoEm ? "Trocar foto" : "Enviar foto"}
        </button>
        {r.fotoEm && (
          <button type="button" disabled={pendente} onClick={() => rodar(() => salvarFoto(null), "Foto removida.")} className="btn btn-ghost">
            <Trash2 size={16} /> Remover
          </button>
        )}
      </div>
      <p className="basis-full text-xs text-muted">PNG, JPG ou WebP até 2 MB. Aparece no topo, na Equipe e nos contatos que você atualizar.</p>
    </div>
  );
}

export function FormPin() {
  const { pendente, rodar } = useAcao();
  return (
    <form
      className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
      onSubmit={(e) => {
        e.preventDefault();
        const f = e.currentTarget;
        const [atual, novo] = [campo(f, "atual"), campo(f, "novo")];
        rodar(() => trocarPin(atual, novo), "PIN trocado.", () => f.reset());
      }}
    >
      <label className="block text-sm font-medium">
        PIN atual
        <input name="atual" type="password" inputMode="numeric" pattern="\d{4}" title="O PIN tem 4 números." maxLength={4} required autoComplete="off" className="field mt-1" />
      </label>
      <label className="block text-sm font-medium">
        Novo PIN (4 números)
        <input name="novo" type="password" inputMode="numeric" pattern="\d{4}" title="O PIN tem 4 números." maxLength={4} required autoComplete="off" className="field mt-1" />
      </label>
      <button disabled={pendente} className="btn btn-outline">
        Trocar PIN
      </button>
    </form>
  );
}

type AcaoEmpresa = (nome: string, email: string, senha: string) => Promise<string | undefined>;

/** Nome da empresa e e-mail dos recrutadores; a senha de quem confirma vem em `rotuloSenha`. */
export function FormEmpresa({ nome, email, acao, rotuloSenha }: { nome: string; email: string; acao: AcaoEmpresa; rotuloSenha: string }) {
  const { pendente, rodar } = useAcao();
  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        const f = e.currentTarget;
        const [n, m, s] = [campo(f, "nome"), campo(f, "email"), campo(f, "senha")];
        rodar(() => acao(n, m, s), "Dados da empresa atualizados.", () => {
          (f.elements.namedItem("senha") as HTMLInputElement).value = "";
        });
      }}
    >
      <label className="block text-sm font-medium">
        Nome da empresa
        <input name="nome" defaultValue={nome} required minLength={2} className="field mt-1" />
      </label>
      <label className="block text-sm font-medium">
        E-mail dos recrutadores
        <input name="email" type="email" defaultValue={email} required autoComplete="email" className="field mt-1" />
      </label>
      <label className="block text-sm font-medium sm:col-span-2">
        {rotuloSenha}
        <input name="senha" type="password" required autoComplete="current-password" className="field mt-1" />
      </label>
      <div className="sm:col-span-2">
        <button disabled={pendente} className="btn btn-primary">
          Salvar dados da empresa
        </button>
      </div>
    </form>
  );
}

/** Troca de senha com medidor. `rotuloAtual` diz qual senha confirma (a própria ou a do administrador). */
export function FormSenha({ acao, rotuloAtual, botao }: { acao: (atual: string, nova: string) => Promise<string | undefined>; rotuloAtual: string; botao: string }) {
  const { pendente, rodar } = useAcao();
  const [nova, setNova] = useState("");
  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        const f = e.currentTarget;
        const [atual, n] = [campo(f, "atual"), campo(f, "nova")];
        rodar(() => acao(atual, n), "Senha trocada.", () => {
          f.reset();
          setNova("");
        });
      }}
    >
      <label className="block text-sm font-medium">
        {rotuloAtual}
        <input name="atual" type="password" required autoComplete="current-password" className="field mt-1" />
      </label>
      <div>
        <label className="block text-sm font-medium">
          Nova senha
          <input
            name="nova"
            type="password"
            required
            autoComplete="new-password"
            aria-describedby="medidor-nova"
            onChange={(e) => {
              setNova(e.currentTarget.value);
              e.currentTarget.setCustomValidity(erroSenha(e.currentTarget.value) ?? "");
            }}
            className="field mt-1"
          />
        </label>
        <MedidorSenha senha={nova} id="medidor-nova" />
      </div>
      <div className="sm:col-span-2">
        <button disabled={pendente} className="btn btn-outline">
          {botao}
        </button>
      </div>
    </form>
  );
}

const TEMAS: [ModoTema, string, typeof Sun][] = [
  ["escuro", "Escuro", Moon],
  ["claro", "Claro", Sun],
  ["sistema", "Igual ao aparelho", Monitor],
];
const semAssinatura = () => () => {};

/** O tema mora no navegador (localStorage), como o botão do topo; no servidor nenhum vem marcado. */
export function EscolhaTema() {
  const salvo = useSyncExternalStore(semAssinatura, modoSalvo, () => null);
  const [escolhido, setEscolhido] = useState<ModoTema | null>(null);
  const atual = escolhido ?? salvo;
  return (
    <fieldset className="grid gap-2 sm:grid-cols-3">
      <legend className="sr-only">Tema</legend>
      {TEMAS.map(([modo, nome, Icone]) => (
        <label key={modo} className="opcao-tema card p-4 text-sm font-semibold">
          <input
            type="radio"
            name="tema"
            className="sr-only"
            checked={atual === modo}
            onChange={() => {
              aplicarTema(modo);
              setEscolhido(modo);
            }}
          />
          <Icone size={18} className="text-primary" aria-hidden /> {nome}
        </label>
      ))}
    </fieldset>
  );
}

export function SwitchAvisos({ ligado }: { ligado: boolean }) {
  const { pendente, rodar } = useAcao();
  return (
    <label className="flex items-center justify-between gap-4">
      <span>
        <span className="block text-sm font-semibold">Avisos no sino</span>
        <span className="block text-xs text-muted">Quando um colega coloca um candidato numa pasta que todos veem.</span>
      </span>
      <Switch
        defaultChecked={ligado}
        disabled={pendente}
        onChange={(e) => {
          const v = e.currentTarget.checked;
          rodar(() => salvarAvisos(v), v ? "Avisos ligados." : "Avisos desligados.");
        }}
      />
    </label>
  );
}

/** Contas criadas antes do acesso do administrador: cria o acesso confirmando com a senha da empresa. */
export function FormCriarAdmin() {
  const { pendente, rodar } = useAcao();
  const [nova, setNova] = useState("");
  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        const f = e.currentTarget;
        const [m, s, senha] = [campo(f, "adminEmail"), campo(f, "adminSenha"), campo(f, "senha")];
        rodar(() => criarAcessoAdmin(m, s, senha), "Acesso do administrador criado. Entre por “Sou administrador” na tela de login.", () => {
          f.reset();
          setNova("");
        });
      }}
    >
      <label className="block text-sm font-medium">
        E-mail do administrador
        <input name="adminEmail" type="email" required autoComplete="off" className="field mt-1" />
      </label>
      <div>
        <label className="block text-sm font-medium">
          Senha do administrador
          <input
            name="adminSenha"
            type="password"
            required
            autoComplete="new-password"
            aria-describedby="medidor-admin"
            onChange={(e) => {
              setNova(e.currentTarget.value);
              e.currentTarget.setCustomValidity(erroSenha(e.currentTarget.value) ?? "");
            }}
            className="field mt-1"
          />
        </label>
        <MedidorSenha senha={nova} id="medidor-admin" />
      </div>
      <label className="block text-sm font-medium sm:col-span-2">
        Senha da empresa, para confirmar
        <input name="senha" type="password" required autoComplete="current-password" className="field mt-1" />
      </label>
      <div className="sm:col-span-2">
        <button disabled={pendente} className="btn btn-primary">
          Criar acesso do administrador
        </button>
      </div>
    </form>
  );
}
