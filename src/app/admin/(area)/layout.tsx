import Link from "next/link";
import { Suspense } from "react";
import { LogOut } from "lucide-react";
import { sairAdmin } from "@/app/actions/auth";
import BotaoTema from "@/components/BotaoTema";
import Logo from "@/components/Logo";
import NavAdmin from "@/components/NavAdmin";
import { adminAtual } from "@/lib/session";

// Área dos gestores: sem busca nem favoritos, só os dados da empresa.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="casca-barra sticky top-0 z-30 border-b border-border px-4 py-3 md:px-6">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link href="/admin" aria-label="Oásis — administração">
            <Logo />
          </Link>
          <span className="chip-neutro chip">Administrador</span>
          <div className="order-last w-full md:order-none md:w-auto">
            <Suspense>
              <NavAdmin />
            </Suspense>
          </div>
          <div className="ml-auto flex items-center gap-1">
            <Suspense>
              <NomeEmpresa />
            </Suspense>
            <BotaoTema />
            <form action={sairAdmin}>
              <button aria-label="Sair" title="Sair" className="btn btn-ghost btn-icone">
                <LogOut size={18} />
              </button>
            </form>
          </div>
        </div>
      </header>
      {children}
    </>
  );
}

async function NomeEmpresa() {
  const empresa = await adminAtual();
  return <span className="mr-2 hidden max-w-48 truncate text-sm font-semibold lg:block">{empresa.nome}</span>;
}
