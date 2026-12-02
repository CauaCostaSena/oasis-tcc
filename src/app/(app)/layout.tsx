import Link from "next/link";
import { Suspense } from "react";
import { LogOut, Users } from "lucide-react";
import { sair } from "@/app/actions/auth";
import { trocarPerfil } from "@/app/actions/recrutadores";
import Avatar from "@/components/Avatar";
import BotaoTema from "@/components/BotaoTema";
import Logo from "@/components/Logo";
import Dock from "@/components/Dock";
import { BotaoBuscar, Sino } from "@/components/NavApp";
import { BuscaGlobal } from "@/components/Spotlight";
import { db } from "@/lib/db";
import { filtrosSalvos } from "@/lib/preferencias";
import { empresaAtual } from "@/lib/session";

// A casca (barra do topo e dock) é estática; só <Recrutador> lê a sessão, dentro do Suspense.
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <header className="casca-barra sticky top-0 z-30 flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border px-4 py-3 md:flex-nowrap md:px-6">
        <Link href="/painel" aria-label="Oásis — início">
          <Logo />
        </Link>
        <div className="order-last w-full md:order-none md:mx-auto md:w-full md:max-w-md">
          <BotaoBuscar />
        </div>
        <div className="ml-auto flex items-center gap-1 md:ml-0 md:gap-2">
          <Suspense>
            <Recrutador />
          </Suspense>
          <div className="flex items-center gap-1">
            <BotaoTema />
            <form action={trocarPerfil}>
              <button aria-label="Trocar perfil" title="Trocar perfil" className="btn btn-ghost btn-icone">
                <Users size={18} />
              </button>
            </form>
            <form action={sair}>
              <button aria-label="Sair" title="Sair" className="btn btn-ghost btn-icone">
                <LogOut size={18} />
              </button>
            </form>
          </div>
        </div>
      </header>
      <div className="pb-[var(--dock-altura)]">{children}</div>
      {/* Fora do header: o backdrop-filter dele prenderia o position: fixed do dock. usePathname pede Suspense. */}
      <Suspense>
        <Dock />
      </Suspense>
    </>
  );
}

/** Quem está usando, o sino e a busca do Ctrl+K: tudo o que depende do perfil escolhido. */
async function Recrutador() {
  const empresa = await empresaAtual();
  const eu = empresa.recrutador;
  const [avisos, salvos] = await Promise.all([
    // Avisos desligados nas Configurações: o sino fica vazio.
    eu.avisos
      ? db.notificacao.findMany({
          where: { empresaId: empresa.id, OR: [{ autorId: { not: eu.id } }, { autorId: null }] },
          orderBy: { criadoEm: "desc" },
          take: 15,
        })
      : [],
    filtrosSalvos(eu.id),
  ]);

  return (
    <>
      <div className="flex items-center gap-2">
        <Link href="/configuracoes" title="Configurações" className="hidden rounded-full md:flex">
          <Avatar r={eu} tamanho={36} />
        </Link>
        <span className="hidden min-w-0 max-w-40 lg:block">
          <span className="block truncate text-sm font-semibold">{eu.nome}</span>
          <span className="block truncate text-xs text-muted">{empresa.nome}</span>
        </span>
        <Sino
          avisos={avisos.map((a) => ({
            id: a.id,
            texto: a.texto,
            link: a.link,
            quando: a.criadoEm.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }),
            nova: a.criadoEm > eu.notificacoesVistasEm,
          }))}
        />
      </div>
      <BuscaGlobal salvos={salvos} />
    </>
  );
}
