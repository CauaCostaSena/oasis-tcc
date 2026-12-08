// Rodar com: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { filtrosDaUrl, filtrosParaParams, montarQuery, normalizar, rotulos, temCriterio } from "./filtros.ts";
import { analisar, similaridade } from "./analise.ts";

const HOJE = new Date("2026-11-14T12:00:00Z");

test("filtros: URL -> filtros -> URL não perde nada", () => {
  const url = "q=ana&em=name&l=Go&l=Rust&loc=Brasil&loc=Lisboa&rmin=5&rmax=50&smin=10&amin=3&sp=1&ord=seguidores";
  const f = filtrosDaUrl(Object.fromEntries([...new Set(new URLSearchParams(url).keys())].map((k) => {
    const v = new URLSearchParams(url).getAll(k);
    return [k, v.length > 1 ? v : v[0]];
  })));
  assert.equal(filtrosParaParams(f).toString(), new URLSearchParams(url).toString());
});

test("filtros: descarta linguagem desconhecida, aspas e números inválidos", () => {
  const f = normalizar({ linguagens: ["Go", "Cobol"], regioes: ['Bra"sil'], minRepos: "-3", texto: ' a"b ' });
  assert.deepEqual(f.linguagens, ["Go"]);
  assert.deepEqual(f.regioes, ["Brasil"]);
  assert.equal(f.minRepos, undefined);
  assert.equal(f.texto, "ab");
  assert.equal(temCriterio(normalizar({ minRepos: 5 })), false);
});

test("filtros: consulta do GitHub", () => {
  const f = normalizar({ texto: "ana", linguagens: ["Go", "Rust"], regioes: ["Brasil", "Lisboa"], minRepos: 5, maxRepos: 50, minAnos: 3, patrocinavel: true });
  assert.equal(
    montarQuery(f, HOJE),
    'ana in:login,name type:user language:"Go" language:"Rust" location:"Brazil" location:"Brasil" location:"Lisboa" repos:5..50 created:<=2023-11-14 is:sponsorable',
  );
  assert.deepEqual(rotulos(f), ["“ana”", "Go", "Rust", "Brasil", "Lisboa", "5–50 repositórios", "conta de 3+ anos", "GitHub Sponsors"]);
});

const repo = (nome, linguagem, extra = {}) => ({
  nome, linguagem, descricao: null, estrelas: 0, forks: 0, atualizado: "2026-06-01T00:00:00Z", url: "", fork: false, topicos: [], ...extra,
});
const pessoa = (login, repos, extra = {}) => {
  const perfil = { login, nome: null, repos: repos.length, seguidores: 50, criadoEm: "2020-01-01T00:00:00Z", ...extra };
  return { perfil, analise: analisar(perfil, repos, HOJE) };
};

test("análise: conta só repositórios próprios e monta o resumo", () => {
  const { analise } = pessoa("ana", [
    repo("flutter_todo", "Dart", { estrelas: 7, topicos: ["flutter"] }),
    repo("flutter_quiz", "Dart", { atualizado: "2022-01-01T00:00:00Z" }),
    repo("api-node", "JavaScript", { descricao: "API REST com Express" }),
    repo("copiado", "Go", { fork: true, estrelas: 99 }),
  ]);
  assert.deepEqual(analise.linguagens, [["Dart", 2], ["JavaScript", 1]]);
  assert.equal(analise.estrelas, 7);
  assert.equal(analise.reposAtivos, 2);
  assert.equal(analise.anosConta, 6);
  assert.deepEqual(analise.areas, ["Mobile", "Back-end e APIs"]);
  assert.match(analise.resumo, /publica principalmente em Dart \(67%\) e JavaScript \(33%\), com projetos de Mobile e Back-end e APIs/);
  assert.match(pessoa("vazio", []).analise.resumo, /não tem repositórios próprios públicos\.$/);
});

test("similaridade: igual = 100, sem nada em comum fica baixa, e aponta os pontos", () => {
  const dart = [repo("flutter_a", "Dart", { topicos: ["flutter"] }), repo("flutter_b", "Dart", { topicos: ["flutter"] })];
  const modelo = pessoa("modelo", dart);
  assert.equal(similaridade(modelo, pessoa("gemeo", dart)).pct, 100);

  const outro = similaridade(modelo, pessoa("outro", [repo("kernel", "C"), repo("driver", "C")], { seguidores: 90000 }));
  assert.ok(outro.pct < 25, `esperava < 25, veio ${outro.pct}`);
  assert.deepEqual(outro.pontos, []);

  const parecido = similaridade(modelo, pessoa("parecido", [...dart, repo("site", "HTML")]));
  assert.ok(parecido.pct > 60 && parecido.pct < 100, String(parecido.pct));
  assert.ok(parecido.pontos.includes("Linguagens em comum: Dart"));
});

import { diasEntre, nivel, resumoAtividade } from "./atividade.ts";
import { mudancasPastas, podeAdministrar, podeVerPasta } from "./visibilidade.ts";
import { agrupar, conversao } from "./relatorios.ts";

test("atividade: total, dias ativos, maior sequência, dia e mês mais ativos", () => {
  const dias = [
    { data: "2026-01-04", total: 0, semana: 0 },
    { data: "2026-01-05", total: 3, semana: 1 },
    { data: "2026-01-06", total: 1, semana: 2 },
    { data: "2026-01-07", total: 0, semana: 3 },
    { data: "2026-02-02", total: 5, semana: 1 },
  ];
  const r = resumoAtividade(dias);
  assert.equal(r.total, 9);
  assert.equal(r.ativos, 3);
  assert.equal(r.maiorSequencia, 2);
  assert.equal(r.diaSemanaTop, 1);
  assert.equal(r.mesTop, "2026-02");
  assert.equal(resumoAtividade([{ data: "2026-01-01", total: 0, semana: 4 }]).diaSemanaTop, null);
  assert.equal(diasEntre("2026-01-01T10:00:00Z", "2026-01-03T01:00:00Z"), 3);
  assert.deepEqual([0, 1, 5, 10].map((t) => nivel(t, 10)), [0, 1, 2, 4]);
});

test("pastas: quem vê e quem administra", () => {
  const privada = { todos: false, criadorId: 1, membros: [{ recrutadorId: 2 }] };
  assert.equal(podeVerPasta(privada, 1), true);
  assert.equal(podeVerPasta(privada, 2), true);
  assert.equal(podeVerPasta(privada, 3), false);
  assert.equal(podeVerPasta({ todos: true, criadorId: 1, membros: [] }, 3), true);
  assert.equal(podeAdministrar(privada, 2), false);
  assert.equal(podeAdministrar({ criadorId: null }, 9), true);
});

test("pastas do favorito: só mexe nas pastas que o recrutador vê", () => {
  // está nas pastas 1 (vejo) e 9 (restrita de um colega); vejo 1, 2 e 3; marco 2 e 9
  const m = mudancasPastas([1, 9], [2, 9], [1, 2, 3]);
  assert.deepEqual(m.adicionar, [2]);
  assert.deepEqual(m.remover, [1]);
  assert.deepEqual(m.restantes, [9]);
  // id que não vejo não entra, mesmo se vier na lista
  assert.deepEqual(mudancasPastas([], [7], [1]).adicionar, []);
  // desmarcar tudo tira só das minhas
  const tudo = mudancasPastas([1, 9], [], [1]);
  assert.deepEqual(tudo.remover, [1]);
  assert.deepEqual(tudo.restantes, [9]);
});

test("relatórios: agrupa por intervalo e conversão sem base é null", () => {
  const fim = new Date("2026-12-01T12:00:00Z");
  const d = (s) => new Date(s);
  // 3 intervalos de 7 dias: [nov 10-17), [nov 17-24), [nov 24-dez 1]
  assert.deepEqual(agrupar([d("2026-12-01T10:00:00Z"), d("2026-11-25T12:00:00Z"), d("2026-11-20T12:00:00Z"), d("2026-01-01")], fim, 7, 3), [0, 1, 2]);
  assert.equal(conversao(1, 0), null);
  assert.equal(conversao(1, 3), 33);
});

import { erroSenha, forcaSenha } from "./senha.ts";

test("senha: força pelas regras cumpridas e o servidor exige todas", () => {
  assert.equal(forcaSenha("abc").forca, "fraca"); // só minúscula
  assert.equal(forcaSenha("abcdefgh1").forca, "media"); // tamanho, minúscula, número
  assert.equal(forcaSenha("Abcdefg1!").forca, "forte");
  assert.deepEqual(forcaSenha("Ábcdefg1").faltam, ["Um símbolo (ex.: ! @ # ?)"]); // acento conta como maiúscula
  assert.match(erroSenha("abcdefgh") ?? "", /maiúscula.*número.*símbolo/);
  assert.equal(erroSenha("Abcdefg1!"), undefined);
  assert.ok(erroSenha("Aa1!" + "x".repeat(80))); // limite do bcrypt
});

import { cartaoValido, precoCentavos, somarPeriodo, validadeOk, vencer } from "./planos.ts";

test("planos: preços, anual com 20% e soma de período sem pular mês", () => {
  assert.equal(precoCentavos("Profissional", "mensal"), 12990);
  assert.equal(precoCentavos("Empresarial", "anual"), 191990); // 199,99 x 12 x 0,8
  assert.equal(precoCentavos("Gratuito", "anual"), 0);
  assert.equal(somarPeriodo(new Date(2026, 0, 31), "mensal").getDate(), 28); // 31/01 -> 28/02
  assert.equal(somarPeriodo(new Date(2026, 4, 10), "anual").getFullYear(), 2027);
});

test("planos: cartão de teste e validade", () => {
  assert.ok(cartaoValido("4242 4242 4242 4242"));
  assert.ok(!cartaoValido("4242 4242 4242 4241"));
  assert.ok(validadeOk("12/30", HOJE));
  assert.ok(!validadeOk("10/26", HOJE));
  assert.ok(!validadeOk("13/30", HOJE));
});

test("planos: vencimento renova, troca o agendado ou volta ao Gratuito", () => {
  const ate = new Date(2026, 9, 14); // venceu em 14/10, hoje é 14/11
  const renova = vencer({ plano: "Profissional", periodo: "mensal", planoAte: ate, proximo: null }, HOJE);
  assert.equal(renova.cobrancas.length, 2); // 14/10 e 14/11
  assert.equal(renova.assinatura.planoAte?.getMonth(), 11);
  const troca = vencer({ plano: "Profissional", periodo: "mensal", planoAte: new Date(2026, 10, 1), proximo: { plano: "Empresarial", periodo: "anual" } }, HOJE);
  assert.equal(troca.assinatura.plano, "Empresarial");
  assert.equal(troca.cobrancas[0].valorCentavos, 191990);
  const cancela = vencer({ plano: "Empresarial", periodo: "anual", planoAte: new Date(2026, 10, 1), proximo: { plano: "Gratuito", periodo: "mensal" } }, HOJE);
  assert.deepEqual([cancela.assinatura.plano, cancela.cobrancas.length], ["Gratuito", 0]);
  const emDia = vencer({ plano: "Profissional", periodo: "anual", planoAte: new Date(2027, 0, 1), proximo: null }, HOJE);
  assert.equal(emDia.cobrancas.length, 0);
});
