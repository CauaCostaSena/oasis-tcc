# Oásis: guia visual

Referência do visual do site, atualizada depois do polimento de 20/11/2026 e da conferência de 24/11/2026. Antes de mexer em qualquer tela, leia este arquivo e `src/app/globals.css`.

## Direção

- Produto para recrutadores de empresas: a maior parte é tela de trabalho (busca, análise, comparação). Clareza e consistência valem mais que efeito.
- Tema **escuro por padrão** e tema **claro**, os dois em verde-água. O tema fica em `data-tema="claro"` no `<html>`, salvo no `localStorage` e aplicado antes da primeira pintura (script em `src/app/layout.tsx`).
- Site todo em português.
- A landing é a única tela "de vitrine". **Desde 02/12/2026 ela é só a abertura animada** (`components/ui/cold-email-crowd-hero.tsx`, componente pedido pelo usuário): multidão (Open Peeps CC0, em `public/landing/pessoas`), sinal do GitHub sobre uma pessoa, contato voando e resposta voltando. Visual **sempre claro, igual ao original** (Inter, Source Serif 4, JetBrains Mono via next/font em `page.tsx`; CSS próprio com prefixo `.rch`), não segue o tema do site. Menu: Planos e benefícios (janela com `components/Planos` dentro de `.tema-claro`), Entrar, Cadastrar. No celular as alturas do farol e da multidão vêm de `--by`/`--top`. As pessoas são bustos: cada figura se apoia no pé da caixa (`object-position: bottom`) e some num degradê na cintura, para ninguém parecer flutuar quando não há outra pessoa na frente. Esse degradê fica **dentro dos SVGs** (`<mask id="oasis-fade-m">`), não em `mask-image` no CSS: a máscara por CSS em 42 figuras em movimento derrubava o FPS. Desempenho (06/12/2026, de 5 para ~45 FPS com CPU 4x mais lenta): manchas do fundo com `radial-gradient` em vez de `filter: blur(80px)`, canvas sem `shadowBlur` e com dpr no máximo 1,5, largura do balão medida só quando o texto muda, e o laço para quando a abertura sai da tela (IntersectionObserver). Não volte a pôr `filter: blur` grande ou `mask-image` nos elementos animados. **Abaixo da abertura** (06/12/2026) fica a seção de diferenciais (`components/Diferenciais.tsx`, `estilos/diferenciais.css`, link "Diferenciais" no menu): cinco cartões claros em grade (Busca e análise, Filtros personalizados, Comparar e semelhantes, Equipe, Contatos e relatórios), cada um com uma miniatura desenhada em HTML com dados fictícios, e uma chamada final verde. A entrada dos cartões é `animation-timeline: view()`, só CSS. O app continua sóbrio.

## Fontes

| Uso | Fonte | Variável |
|---|---|---|
| Títulos (display) | Sora | `--font-sora` / `font-display` |
| Texto | Geist | `--font-geist-sans` / `font-sans` |
| Números e código | Geist Mono | `--font-geist-mono` / `font-mono` |

Números em contagem usam `tabular-nums` (classe `.num`).

## Cores (tokens em `:root`)

| Token | Escuro | Claro | Uso |
|---|---|---|---|
| `--background` | `#050b0b` | `#f2f8f7` | fundo da página |
| `--surface` | `#0c1716` | `#ffffff` | cards, pop-ups |
| `--surface-2` | `#132422` | `#e8f2f0` | trilhos, chips neutros, células |
| `--border` | `#1f3532` | `#d3e3e0` | bordas e divisórias |
| `--foreground` | `#ecf7f4` | `#07201d` | texto principal |
| `--muted` | `#8ea8a3` | `#55706b` | texto secundário |
| `--primary` | `#2dd4bf` | `#0f766e` | ação, destaque, foco |
| `--primary-hover` | `#5eead4` | `#0d5f59` | hover do primário |
| `--primary-soft` | teal 12% | `#d7f1ec` | fundo de hover/seleção |
| `--on-primary` | `#03201c` | `#ffffff` | texto sobre o primário |
| `--danger` / `--danger-soft` | `#fca5a5` / vermelho 12% | `#b91c1c` / `#fee2e2` | erros, excluir |

No Tailwind viram `bg-surface`, `text-muted`, `border-border`, `text-primary` etc. (`@theme inline` em `globals.css`).

**Laranja neon `#FE5F2F`**: cor exclusiva de "candidato já salvo pela empresa" (`.neon-salvo`, `.selo-salvo`). No tema claro o selo usa `#c2410c` para ter contraste. Não usar essa cor para mais nada.

**Gráficos** (`--serie-1..6`): uma cor fixa por candidato, na ordem em que entrou na comparação. Paleta conferida para daltonismo.

| | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| Escuro | `#3987e5` | `#d95926` | `#199e70` | `#c98500` | `#d55181` | `#0ca30c` |
| Claro | `#2a78d6` | `#eb6834` | `#1baf7a` | `#eda100` | `#e87ba4` | `#008300` |

A tabela de linguagens usa uma cor só (`--primary` misturado a `--surface-2`, no máximo 45%) para o número continuar legível.

## Forma, sombra e movimento

- Cantos: `--r-card: 1rem` (cards, pop-ups flutuantes) e `--r-controle: 0.75rem` (botões, campos, toasts). O `dialog.popup` usa 1.25rem.
- Sombra: só `--sombra`, e só em elementos que flutuam (`.flutuante`, pop-ups). Cards comuns têm **apenas borda**.
- Curvas: `--ease-out: cubic-bezier(0.16,1,0.3,1)` para quase tudo; `--ease-in-out` para trocas de estado.
- Durações: `--dur-1: 140ms` (hover, toque), `--dur-2: 240ms` (abrir/fechar), `--dur-3: 480ms` (entrada de tela).
- Nada de mola ou "bounce" (o detector do Impeccable acusa).
- **Um momento de movimento por tela.** Ex.: no Início a busca entra (`.entra`); nos resultados os cards entram em cascata (`--n` = índice, 50 ms cada, máx. 11).
- `prefers-reduced-motion`: todas as animações são desligadas no fim de `globals.css` e de cada `estilos/*.css`. O neon laranja vira borda fixa.

## Componentes base (`globals.css`)

| Classe | O que é |
|---|---|
| `.btn` + `.btn-primary` / `.btn-outline` / `.btn-ghost` | botões; altura mín. 2.5rem, ícone 1rem, `scale(0.97)` ao clicar |
| `.btn-icone` | botão só com ícone (ícone 1.125rem); sempre com `aria-label` |
| `.btn-perigo` | ação destrutiva (hover vermelho) |
| `svg.seta` dentro de `.btn` | seta que anda 3px no hover |
| `.card` / `.card-hover` | superfície com borda; hover muda borda e fundo |
| `.flutuante` | painel que flutua (sino, menus): borda + `--sombra` |
| `.vidro` | barra com fundo 86% + blur 10px |
| `.chip` / `.chip-neutro` | etiquetas pequenas (ícone 0.75rem) |
| `.subtitulo` | linha abaixo do título da página (muted, 0.9375rem) |
| `.rotulo` | rótulo de campo (muted, 0.8125rem, 500) |
| `.field` | input/select; foco = borda primária + anel `--primary-soft` |
| `.alerta` | mensagem de erro (`role="alert"`) |
| `.switch` | interruptor (filtros, "Mostrar já salvos") |
| `.neon-check` | checkbox animado (selecionar para comparar) |
| `.neon-salvo` / `.selo-salvo` | linha laranja que circula o card / selo "já salvo" |
| `dialog.popup` | pop-up de filtros (`<dialog>` nativo) |
| `.barra` | barra de progresso do plano (enche ao abrir) |
| `.carregando` + `.lsv-spark` (`estilos/spark.css`, `components/ui/spark.tsx`) | **desde 03/12/2026** toda espera mostra a faísca (Spark, loadsv, MIT) com "Carregando" pequeno embaixo: `<Carregando />` nos `Suspense` e pop-ups; `<Pendente texto="Salvando" />` dentro dos botões. `.esqueleto` não é mais usado |
| `.aviso-campo` (`estilos/escolha.css`, `components/AvisosCampo.tsx`) | substitui o balão nativo "Preencha este campo." em **todo** formulário: popover (fica por cima dos `<dialog>`), texto em português a partir do `validity`, só o primeiro campo errado, borda vermelha `.campo-invalido`. Campos com `pattern` levam `title` (vira a mensagem) |
| `.lista-escolha`, `input.radio`, `input.caixa`, `select.field` (`estilos/escolha.css`) | listas de opções em card (pastas, motivos), rádio e checkbox nativos no visual do site (nada de `accent-color`), lista suspensa com a seta do site |
| `.carimbo` / `.carimbo-mini` | carimbo escolar vermelho (borda dupla, torto, tinta falhada por máscara) sobre o card quando um colega tirou o candidato das pastas dele com um motivo (`components/Carimbo.tsx`) |
| `.entra` | entrada com fade + 14px |
| `.pasta*` | pastas de favoritos que abrem no hover/foco |
| `.titulo-gigante` | título enorme da landing, cor sólida |
| `kbd.tecla` | atalho de teclado (sem `display` próprio, para `hidden` funcionar) |
| `.tema-claro-so` / `.tema-escuro-so` | mostrar algo só num tema |
| `.tema-botao` (`estilos/tema.css`) | botão de tema "céu": sol e nuvens no claro, lua e estrelas no escuro; estado vem de `data-tema`. A troca de tema é seca (`data-trocando-tema` desliga as transições do site por um quadro) |
| `.ffl-*` (`estilos/pasta-portfolio.css`, `components/ui/frosted-folder-lookbook.tsx`) | **desde 03/12/2026** o portfólio é uma pasta de plástico fosco na cor dele (componente Frosted Folder Lookbook adaptado). Na lista de Favoritos é a capa fechada e parada (`href`); na página do portfólio ela **abre sozinha** (`abrirApos`): sai o prendedor, a capa gira e as fichas dos candidatos (nome, @usuário, linguagem, cidade, último contato; mais de 4 vira "+N") se espalham. Pedido: **sem fotos, sem brilho, sem inclinar com o mouse** |
| `.cor-opcao` | bolinha de cor para escolher a cor do portfólio |
| `.dock*` (`estilos/dock.css`) | dock de navegação; tokens próprios `--dock-*` para não mudar as curvas do site |
| `.medidor-senha` (`estilos/config.css`, `MedidorSenha.tsx`) | 5 barrinhas (fraca vermelho, média âmbar, forte primária) + regras que faltam: cinza antes de digitar, vermelho com X depois; a regra cumprida some. Regras em `lib/senha.ts` (servidor usa as mesmas) |
| `.avatar` (`estilos/config.css`, `Avatar.tsx`) | foto do recrutador (rota `/api/recrutadores/[id]/foto`) ou a inicial sobre a primária; redonda |
| `.opcao-tema` | rádio em forma de card (Configurações → Aparência) |

Toasts (Sonner) seguem o tema: canto inferior direito, botão de fechar, ícone na cor primária (erro em vermelho).

## CSS por área (`src/app/estilos/`)

Importados em `globals.css` depois do Tailwind.

- `acesso.css`: login/cadastro/perfis (`.girando` spinner, `.pin-campo`, `.perfil-avatar`).
- `app.css`: casca do app (`.casca-barra` com blur só no desktop, `.card.spot` da busca, `.sugestao`, `.chip-opcao`, `kbd.tecla`).
- `analise.css`: candidato, favoritos, comparações (`.an-capa`, `.an-numeros`, `.an-linha`, `.an-acao` barra fixa de comparar, `.an-radar-serie`/`.an-barra` gráficos que se desenham, `.an-modelo`, `.an-estrela`).

## Ícones

**Logo (desde 03/12/2026):** palmeira com folhas que terminam em nós de circuito e marcas de código, sobre uma duna que vira onda. É vetor próprio em `components/Logo.tsx` (`MarcaOasis`, traço `currentColor`); abaixo de 40px usa a versão simples (traço grosso, sem marcas). Ícone da aba: `app/icon.svg` (fundo `--surface` escuro, traço `#2dd4bf`). Não usar mais o `Palmtree` do lucide.

Só **lucide-react** (exceções: os ícones 3D do dock, SVG próprios em `Dock.tsx`, e a logo). Nada de caracteres no lugar de ícone (✳, ↑, ★). Tamanhos: 16 em botões e listas, 18 em atalhos e navegação, 12–14 em chips e metadados, 32 em estados vazios. Repositórios = `BookMarked`.

## Layout das telas

- `<main className="mx-auto w-full max-w-6xl px-6 py-10">` em todas as páginas do app.
- Título: `h1` `text-3xl sm:text-4xl font-bold` + `.subtitulo` logo abaixo. **Sem etiqueta em cima do título.**
- Grades de cards: `grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3` (o `grid-cols-1` evita vazar 3px no celular).
- **Navegação (desde 01/12/2026):** barra do topo horizontal (logo, busca, avatar que leva às Configurações, sino, tema, trocar perfil, sair) e um **dock** fixo embaixo, centralizado, com 7 ícones 3D: Início, Favoritos, Comparações, Semelhantes, Histórico, Equipe (três pessoas), Configurações (controles deslizantes). Desde 08/12/2026 Relatórios saiu do dock e é só do administrador (`components/Dock.tsx`, `estilos/dock.css`). Ícones crescem perto do mouse com mola amortecida (exceção pedida à regra "sem mola"; sem quique ao clicar). Não há nome flutuando no hover: só a página atual mostra o nome, fixo embaixo do ícone (`.dock-nome`). Ícone novo segue o molde `SquircleShell` e anima só transform/opacity no hover. No escuro a prateleira é vidro escuro quase opaco (tokens `--surface`/`--surface-2`); no claro, a variante verde-clara. O tamanho do ícone no celular sai de `tamanhoPara`.
- O conteúdo reserva `--dock-altura` embaixo (`pb-[var(--dock-altura)]`). A barra de comparar (`.an-acao`) e os toasts ficam acima do dock.
- O dock é renderizado fora do `<header>`: o `backdrop-filter` do header prenderia o `position: fixed`.
- Busca Spotlight fixa no Início e em `/busca`; `Ctrl+K` abre em qualquer página (via `createPortal`, porque `backdrop-filter` prende `position: fixed`). No celular o atalho aparece como "o botão Buscar no topo".
- Card de candidato: o card inteiro é um link (link esticado), sem botão "Ver perfil". Favoritar fica por cima.
- Listas (comparações, atalhos, histórico) em vez de grades de cards iguais.

## O que não fazer (já foi removido)

- Etiqueta/eyebrow acima de títulos; numeração "01 —" / "#01".
- Texto em degradê; brilho verde em botões; blur em cada card.
- Grade de pontos no fundo; `background-attachment: fixed` (o fundo tem um único brilho radial).
- Grades de cards idênticos com ícone + título + texto.
- A mesma animação de entrada em tudo.
- Tilt 3D nos cards de resultado.

## Armadilhas técnicas

- CSS próprio fora de `@layer` ganha das utilidades do Tailwind. Se uma classe própria define `display`, `hidden`/`md:flex` param de funcionar: use `!hidden` ou não defina `display` na classe.
- `backdrop-filter` num pai prende filhos `position: fixed`: por isso a barra do celular é sólida e o Ctrl+K usa portal.
- `usePathname` em rota dinâmica precisa de `Suspense` (Next 16 com cacheComponents).

## Textos que entraram no polimento

- Landing: "Da busca à decisão em quatro passos" e "Sem planilha e sem abrir um perfil por vez".
- Login e landing mostram prévias fictícias marcadas como "exemplo ilustrativo".
- Resumo do candidato: "19 estrelas" em vez de "19★" (comparações antigas guardam o texto antigo).
- Histórico agrupado por dia no fuso do servidor.

## Onde está cada coisa

| Área | Arquivos |
|---|---|
| Tokens e componentes base | `src/app/globals.css` |
| Fontes, tema, toasts | `src/app/layout.tsx` |
| Landing | `src/app/page.tsx`, `components/ui/cold-email-crowd-hero.tsx`, `components/Diferenciais.tsx`, `components/Planos.tsx` (as seções antigas, o card 3D, `landing.css`, `Tilt` e `BarraRolagem` foram apagados em 02/12/2026) |
| Acesso | `components/FormularioAuth.tsx`, `components/SelecaoPerfil.tsx`, `app/perfis/page.tsx` |
| Casca do app | `app/(app)/layout.tsx`, `components/Dock.tsx`, `components/NavApp.tsx` (busca e sino), `components/Spotlight.tsx`, `components/BotaoTema.tsx` |
| Portfólios e contatos | `app/(app)/portfolios/[id]`, `components/Portfolio.tsx`, `components/ui/frosted-folder-lookbook.tsx`, `app/actions/portfolios.ts` |
| Favoritos em várias pastas (03/12/2026) | `components/BotaoFavorito.tsx` (pop-up de pastas com caixas; remover pergunta portfólios e o motivo), `components/Carimbo.tsx`, `app/actions/candidatos.ts` (`salvarPastas`, `removerFavorito`, `decidirCarimbo`), regra pura `mudancasPastas` e `MOTIVOS_REMOCAO` em `lib/visibilidade.ts`, tabelas `FavoritoPasta` e `RemocaoFavorito` |
| Avisos e espera | `components/AvisosCampo.tsx` (no layout raiz), `components/Carregando.tsx` (`Carregando`, `Pendente`), `components/ui/spark.tsx` |
| Logo | `components/Logo.tsx` (`MarcaOasis`), `app/icon.svg` |
| Atividade e comparação manual | `components/Atividade.tsx`, `components/ComparacaoManual.tsx` (na página `comparar`) |
| Administrador (08/12/2026) | `app/admin/entrar` (login próprio), `app/admin/(area)`: Relatórios em `page.tsx` (gráficos em SVG, cores `--serie-1..4` fixas por série; hoje e 7 dias, por recrutador, entrevistas), `recrutadores`, `empresa`, `plano`, `pagamento` (simulado: cartão em `components/ui/liquid-glass-checkout.tsx`, cartão 3D com água em WebGL adaptado do Nimbus UI "Tidepool" e recolorido em verde-água; Pix em `components/PagamentoPix.tsx`, com QR desenhado com módulos aleatórios, chave UUID e CRC errado de propósito; boleto só confirma). Barra do topo com abas (`components/NavAdmin.tsx`), sem dock e sem busca. Formulários em `components/AdminForms.tsx` |
| Planos e preços | `lib/planos.ts` (única fonte de preço; landing, cadastro e admin usam), `components/EscolhaPlano.tsx`, renovação em `lib/assinatura.ts` |
| Política de privacidade | `app/privacidade` (link no rodapé do login, cadastro e diferenciais) |
| Equipe | `app/(app)/equipe` (colegas, pastas deles, quem salvou, buscas e contatos) |
| Configurações | `app/(app)/configuracoes` + `components/Configuracoes.tsx`; tema claro/escuro/sistema em `lib/tema.ts` |
| Resultados | `components/CardCandidato.tsx`, `components/Carregando.tsx`, `app/(app)/busca`, `painel`, `historico`, `semelhantes` |
| Análise | `app/(app)/candidato/[login]`, `favoritos` (`components/Pastas.tsx`), `comparar`, `comparacoes`, `components/ComparacaoView.tsx`, `components/Comparacoes.tsx`, `components/FormAvaliacao.tsx` |

## Conferido em 24/11/2026

- **Pastas:** criar, renomear e excluir funcionam de ponta a ponta, com toast. Excluir **não pede confirmação** (apaga na hora; os favoritos continuam). Fica a decisão de colocar uma confirmação.
- **Máscara do CNPJ:** o cursor fica no lugar ao digitar ou apagar no meio do número (`aplicarMascara` em `FormularioAuth.tsx`).
- **Tema claro a 375px:** landing, login, cadastro, perfis e todas as páginas internas, sem vazamento lateral. Corrigido:
  - rótulos "Comparações" e "Semelhantes" cortados na barra de baixo (`tracking-tight` no celular);
  - pastas da landing antiga (removida em 02/12/2026): em tela de toque já apareciam abertas, e a dica "Passe o mouse" só aparecia onde há mouse;
  - o nome da pasta não reserva mais espaço para o botão "…" quando ele não existe (`PastaVisual`).
- **Ctrl+K:** a saída agora é um fade de 160 ms, sem mola; some em cerca de 0,35 s depois do Esc. A entrada continua como antes.
- **Tabelas da comparação:** no celular rolam dentro do próprio card (de propósito).

## Pendências visuais

- 21st.dev: a skill está instalada, mas o servidor MCP dela não conecta (sem ferramentas `search`/`get_component`; provavelmente falta a chave `API_KEY_21ST`). Componentes seguem feitos à mão.
- Excluir pasta sem confirmação (ver acima).
- O tema escuro no celular não foi refeito depois destas correções.
