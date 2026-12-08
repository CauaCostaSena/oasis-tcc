// Seção "Diferenciais" da landing (06/12/2026), logo abaixo da abertura e no mesmo visual claro dela.
// As miniaturas imitam as telas do sistema com dados fictícios (marcados como exemplo ilustrativo).
// Estilos em app/estilos/diferenciais.css. Sem JavaScript: a entrada dos cartões é animação ligada à rolagem, só em CSS.
import Link from "next/link";
import { ArrowRight, BarChart3, Filter, GitCompareArrows, Search, Users } from "lucide-react";

function Cartao({ icone: Icone, rotulo, titulo, texto, className = "", children }: { icone: typeof Search; rotulo: string; titulo: string; texto: string; className?: string; children: React.ReactNode }) {
  return (
    <article className={`dif-cartao ${className}`}>
      <div className="dif-mini" aria-hidden="true">{children}</div>
      <div className="dif-texto">
        <span className="dif-rotulo"><Icone size={14} aria-hidden="true" />{rotulo}</span>
        <h3>{titulo}</h3>
        <p>{texto}</p>
      </div>
    </article>
  );
}

export default function Diferenciais() {
  return (
    <section id="diferenciais" className="dif" aria-labelledby="dif-titulo">
      <div className="dif-in">
        <header className="dif-cab">
          <span className="dif-kick"><i />Diferenciais</span>
          <h2 id="dif-titulo">Sem planilha e sem abrir <em>um perfil por vez.</em></h2>
          <p>Da primeira busca à entrevista marcada, o trabalho todo da equipe fica no Oásis, com os dados públicos do GitHub já lidos e organizados.</p>
        </header>

        <div className="dif-grade">
          <Cartao icone={Search} rotulo="Busca e análise" className="dif-largo" titulo="O perfil já chega resumido" texto="Busque por linguagem, cidade, número de repositórios, seguidores e idade da conta. Cada candidato vem com as linguagens que mais usa e um resumo dos projetos, montado só com contas sobre os dados públicos, sem IA.">
            <div className="m-cand">
              <div className="m-cand-topo">
                <span className="m-av">MC</span>
                <div><b>Marina Couto</b><small>@marinac · Salvador</small></div>
                <span className="m-tag verde">Disponível</span>
              </div>
              <div className="m-barra" role="presentation">
                <i style={{ width: "58%", background: "#2e7d5b" }} />
                <i style={{ width: "27%", background: "#8cc5a6" }} />
                <i style={{ width: "15%", background: "#c9d8cf" }} />
              </div>
              <div className="m-legenda"><span><i style={{ background: "#2e7d5b" }} />TypeScript 58%</span><span><i style={{ background: "#8cc5a6" }} />Go 27%</span><span><i style={{ background: "#c9d8cf" }} />Shell 15%</span></div>
              <p className="m-resumo">“Publica principalmente em TypeScript e Go, com projetos de Back-end e APIs. 42 repositórios próprios, ativa nas últimas semanas.”</p>
            </div>
          </Cartao>

          <Cartao icone={Filter} rotulo="Filtros personalizados" titulo="Sua busca de sempre, num clique" texto="Combine os filtros uma vez, dê um nome e use de novo quando quiser. Cada recrutador guarda até 20.">
            <ul className="m-filtros">
              <li><b>Back-end Salvador</b><span>Go</span><span>Salvador</span><span>10+ repositórios</span></li>
              <li><b>Mobile experiente</b><span>Dart</span><span>Kotlin</span><span>conta de 5+ anos</span></li>
              <li className="m-novo">+ Salvar filtro atual</li>
            </ul>
          </Cartao>

          <Cartao icone={GitCompareArrows} rotulo="Comparar e semelhantes" className="dif-meio" titulo="Lado a lado, com os números certos" texto="Compare candidatos nas métricas que você escolher e com seus próprios critérios, como “Sabe Docker”. Gostou de alguém? O Oásis acha perfis parecidos pelas linguagens, pelo tipo de projeto e pelo porte.">
            <div className="m-comp">
              <div className="m-comp-leg"><span><i className="a" />@marinac</span><span><i className="b" />@joaop</span></div>
              {[["Repositórios", 84, 61], ["Estrelas", 46, 92], ["Commits no ano", 77, 58]].map(([nome, a, b]) => (
                <div key={nome} className="m-comp-linha">
                  <small>{nome}</small>
                  <div><i className="a" style={{ width: `${a}%` }} /><i className="b" style={{ width: `${b}%` }} /></div>
                </div>
              ))}
              <div className="m-sem"><span className="m-av p">JP</span><span><b>@joaop</b> é 86% parecido</span><span className="m-tag">linguagens · projetos · porte</span></div>
            </div>
          </Cartao>

          <Cartao icone={Users} rotulo="Equipe" className="dif-meio" titulo="Uma conta, a equipe inteira" texto="Cada recrutador entra com seu PIN. Pastas podem ser da empresa toda ou restritas, e comentários sobre candidatos, públicos ou privados. Se um colega tira alguém da pasta, o motivo fica num carimbo para você decidir.">
            <div className="m-pasta">
              <div className="m-pasta-aba">Back-end · restrita</div>
              <div className="m-pasta-corpo">
                <div className="m-linha"><span className="m-av">MC</span><b>Marina Couto</b></div>
                <div className="m-linha"><span className="m-av p">RA</span><b>Rafael Alves</b><span className="m-carimbo">Reprovado</span></div>
                <div className="m-time"><span className="m-av s1">A</span><span className="m-av s2">B</span><span className="m-av s3">C</span><small>3 recrutadores</small></div>
              </div>
            </div>
          </Cartao>

          <Cartao icone={BarChart3} rotulo="Contatos e relatórios" className="dif-largo dif-deitado" titulo="Cada abordagem registrada" texto="Anote cada tentativa de contato, por e-mail, telefone ou LinkedIn, e o resultado. Monte portfólios para apresentar candidatos e acompanhe nos relatórios o funil e o desempenho de cada recrutador.">
            <div className="m-rel">
              <ol className="m-contatos">
                <li><span className="m-canal">E-mail</span>@marinac<span className="m-tag verde">Entrevista marcada</span></li>
                <li><span className="m-canal">LinkedIn</span>@joaop<span className="m-tag">Em conversa</span></li>
                <li><span className="m-canal">Telefone</span>@luiza.dev<span className="m-tag ambar">Recusou</span></li>
              </ol>
              <div className="m-funil">
                {[["Buscas", 120], ["Salvos", 34], ["Contatados", 18], ["Entrevistas", 5]].map(([nome, n]) => (
                  <div key={nome}><small>{nome}</small><i style={{ width: `${Math.max(6, (Number(n) / 120) * 100)}%` }} /><b>{n}</b></div>
                ))}
              </div>
            </div>
          </Cartao>
        </div>
        <p className="dif-nota">Telas com dados fictícios, só para ilustrar. <Link href="/privacidade">Política de privacidade</Link></p>

        <div className="dif-cta">
          <div>
            <h3>Comece com 20 buscas grátis por mês.</h3>
            <p>O plano Gratuito já tem 10 favoritos e 2 perfis de recrutador.</p>
          </div>
          <div className="dif-cta-btns">
            <Link href="/cadastro" className="dif-btn pri">Cadastrar empresa<ArrowRight size={16} aria-hidden="true" /></Link>
            <Link href="/login" className="dif-btn">Já tenho conta</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
