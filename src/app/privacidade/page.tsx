import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import BotaoTema from "@/components/BotaoTema";
import Logo from "@/components/Logo";

export const metadata: Metadata = { title: "Política de privacidade — Oásis" };

// shortcut: e-mail de contato ainda não definido pelo grupo; trocar o null pelo endereço quando chegar.
const CONTATO: string | null = null;
const ATUALIZADA = "8 de dezembro de 2026";

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="text-xl font-bold">{titulo}</h2>
      <div className="mt-3 space-y-3 leading-relaxed text-muted [&_li]:ml-5 [&_li]:list-disc [&_strong]:text-foreground">{children}</div>
    </section>
  );
}

export default function Privacidade() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-10">
      <div className="flex items-center justify-between">
        <Link href="/" className="btn btn-ghost !px-3">
          <ArrowLeft size={16} /> Início
        </Link>
        <BotaoTema />
      </div>
      <div className="mt-8">
        <Logo />
      </div>
      <h1 className="mt-8 text-3xl font-bold sm:text-4xl">Política de privacidade</h1>
      <p className="subtitulo mt-2">Como o Oásis trata dados pessoais, de acordo com a LGPD (Lei 13.709/2018). Atualizada em {ATUALIZADA}.</p>

      <Secao titulo="Quem somos">
        <p>
          O Oásis é um sistema de apoio ao recrutamento de desenvolvedores, criado como Trabalho de Conclusão de Curso no SENAI Dendezeiros, em Salvador. Ele
          ajuda empresas a encontrar e avaliar candidatos a partir do que eles publicaram no GitHub.
        </p>
      </Secao>

      <Secao titulo="Dados de desenvolvedores (candidatos)">
        <p>
          O Oásis usa <strong>somente dados que o próprio desenvolvedor deixou públicos no GitHub</strong>, lidos pela API oficial do GitHub:
        </p>
        <ul>
          <li>nome, nome de usuário, foto, biografia, cidade, empresa e site do perfil;</li>
          <li>e-mail e perfil de rede social, só quando a pessoa os publicou no GitHub;</li>
          <li>repositórios públicos, linguagens, estrelas, forks e atividade pública de contribuições.</li>
        </ul>
        <p>
          O Oásis <strong>não acessa</strong> repositórios privados, senhas, mensagens nem nenhum dado que não esteja público. O desenvolvedor não é avisado nem
          contatado pelo Oásis; quem decide entrar em contato é a empresa, pelos canais que o próprio candidato divulgou.
        </p>
        <p>
          <strong>Finalidade:</strong> recrutamento e seleção. <strong>Base legal:</strong> art. 7º, § 4º da LGPD, que dispensa o consentimento para dados tornados
          manifestamente públicos pelo titular, respeitados os direitos dele e os princípios da lei (finalidade, necessidade e boa-fé).
        </p>
      </Secao>

      <Secao titulo="Quanto tempo os dados ficam guardados">
        <ul>
          <li>Os dados lidos do GitHub ficam numa cópia que é atualizada a cada 24 horas, para não mostrar informação velha.</li>
          <li>Favoritos, notas, comparações e contatos que a empresa registra ficam até a própria empresa remover.</li>
          <li>O histórico de buscas guarda os filtros usados e o número de resultados, não a lista de pessoas encontradas.</li>
        </ul>
      </Secao>

      <Secao titulo="Dados das empresas e recrutadores">
        <p>No cadastro guardamos nome da empresa, CNPJ, e-mails de acesso, nome e foto opcional dos recrutadores.</p>
        <ul>
          <li>Senhas e PINs nunca são guardados como texto: ficam embaralhados (bcrypt) e nem a equipe do Oásis consegue lê-los.</li>
          <li>Cada empresa vê apenas os próprios dados. Pastas privadas só aparecem para quem tem permissão.</li>
          <li>O pagamento dos planos é uma simulação: do cartão só ficam os 4 últimos números.</li>
          <li>Os dados não são vendidos nem compartilhados com terceiros.</li>
        </ul>
      </Secao>

      <Secao titulo="Cookies">
        <p>
          Usamos só os cookies necessários para manter o login (assinados, inacessíveis a scripts da página e válidos por 7 dias). A escolha de tema claro ou
          escuro fica salva no seu navegador. Não há cookies de propaganda nem de rastreamento.
        </p>
      </Secao>

      <Secao titulo="Seus direitos">
        <p>
          Pela LGPD (art. 18), qualquer pessoa pode pedir para saber quais dados seus o Oásis usa, corrigi-los ou deixar de aparecer no Oásis. Se você é
          desenvolvedor e não quer aparecer nas buscas, ou é de uma empresa cliente e quer apagar seus dados, escreva para{" "}
          {CONTATO ? (
            <a href={`mailto:${CONTATO}`} className="font-semibold text-primary hover:underline">
              {CONTATO}
            </a>
          ) : (
            <strong>o e-mail de contato do Oásis (em definição)</strong>
          )}
          . O Oásis não envia e-mails a candidatos.
        </p>
      </Secao>
    </main>
  );
}
