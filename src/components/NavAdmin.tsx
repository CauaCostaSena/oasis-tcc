"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Building2, CreditCard, Users } from "lucide-react";

const ITENS = [
  ["/admin", "Relatórios", BarChart3],
  ["/admin/recrutadores", "Recrutadores", Users],
  ["/admin/plano", "Plano", CreditCard],
  ["/admin/empresa", "Empresa", Building2],
] as const;

export default function NavAdmin() {
  const caminho = usePathname();
  return (
    <nav aria-label="Administração" className="flex gap-1 overflow-x-auto">
      {ITENS.map(([href, nome, Icone]) => {
        const ativo = href === "/admin" ? caminho === "/admin" : caminho.startsWith(href) || (href === "/admin/plano" && caminho.startsWith("/admin/pagamento"));
        return (
          <Link
            key={href}
            href={href}
            aria-current={ativo ? "page" : undefined}
            className={`btn !min-h-10 whitespace-nowrap !px-3 ${ativo ? "bg-primary-soft text-primary" : "btn-ghost"}`}
          >
            <Icone size={18} /> {nome}
          </Link>
        );
      })}
    </nav>
  );
}
