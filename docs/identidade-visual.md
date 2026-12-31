# Identidade visual: a lápis

O site é uma folha branca desenhada com o traço do Eduardo. O traço foi medido em três desenhos dele, de 2020, e virou números ([estilo-ek](estilo-ek/README.md)); letras, botões, linhas e cenas saem desses números. São dois lápis: grafite para tudo e laranja para um destaque por vez. Substitui a Preto Piano (ver decisão 022 em [decisões](decisoes.md)).

## Arquivos

```
src/styles/
  index.css           Ponto de entrada: fontes, tokens, kit, base e componentes
  tokens.css          Variáveis CSS: cores, letras, espaço, foco e movimento
  fonts.css           As três letras desenhadas (arquivos em src/fonts/)
  pencil-kit.css      Molduras, réguas, hachuras e anéis a lápis, como variáveis
  pencil/             Os desenhos do kit, gerados por scripts/pencil-kit.mjs
  base.css            Estilos dos elementos HTML (body, títulos, links, foco)
  components.css      Padrões compartilhados: .container, .section, .button, .tag, .key
  contrast.test.ts    Verifica o contraste dos pares de cor usados em texto, nas duas cenas
src/sections/story/
  pencil.ts           O traço: transforma pontos em linhas com largura, falhas e hachura do estilo
  pencil.css          Cores e pressão de cada tipo de linha
src/components/
  PencilIcon.tsx      Setas, lupa, envelope e outros ícones de interface
  PencilDefs.tsx      Hachuras usadas nos logos, desenhadas uma vez por página
```

O estilo de cada componente fica num `.css` ao lado dele e usa somente tokens, nunca cores soltas. As exceções são as paletas da noite e da busca rápida, declaradas no topo do CSS de cada uma. O `index.css` é importado antes de tudo em `main.tsx`, para o estilo do componente valer sobre o global.

## Cores

| Token              | Papel     | Grafite   | Uso                                          |
| ------------------ | --------- | --------- | -------------------------------------------- |
| `--bg`             | `#FFFFFF` | `#2A282B` | Fundo                                        |
| `--surface`        | `#F4F3F4` | `#38353A` | Bloco discreto                               |
| `--surface-raised` | `#E9E7EA` | `#48454B` | Item ativo                                   |
| `--text`           | `#262426` | `#FFFFFF` | Títulos e texto                              |
| `--text-muted`     | `#5F5C60` | `#C9C6CA` | Metadados e texto secundário                 |
| `--accent`         | `#B54200` | `#FF9A63` | Laranja legível: links, foco e textos curtos |

Valores fixos nas duas cenas: `--ink` `#262426`, `--paper` `#FFFFFF` e `--orange` `#FF5A00`.

Regras:

- **A folha é branca.** `.scene-dark` é papel coberto de grafite e só aparece em dois lugares: a cena da noite e a busca rápida. Ela troca os valores dos tokens, e os componentes de dentro se adaptam.
- **Não há preto puro.** O escuro é grafite, e preto cheio só entra em detalhe pequeno (pupila, pneu, corda).
- **Um lápis laranja.** Ele marca o que importa: a fila na cidade, as caixas na esteira, a ação principal. No máximo um botão laranja por bloco.
- **Atrás de texto, a pintura é quase lisa.** Nos ladrilhos que ficam sob letras (`--hatch-orange`, `--hatch-orange-strong`, `--hatch-orange-soft` e `--hatch-dark`), risco e fundo têm quase o mesmo tom. Listra marcada disputa com a letra; ela fica para desenho sem texto por cima.
- Como texto sobre branco, `--orange` não tem contraste: ali vale `--accent`.
- Links não usam sublinhado.
- Novos pares de cor para texto entram em `contrast.test.ts`, que exige 4,5:1 nas duas cenas.

## Letras

Três letras desenhadas com o traço E.K. a partir da Mona Sans, por `docs/estilo-ek/letras.py`, e a própria Mona Sans para o texto corrido:

| Token          | Letra                        | Uso                                                      |
| -------------- | ---------------------------- | -------------------------------------------------------- |
| `--font-block` | EK Bloco, contorno hachurado | Nome, título de página e de seção, a partir de 2,5rem    |
| `--font-line`  | EK Linha, um traço só        | Palavras grandes e leves: cargo, andamentos, "A seguir"  |
| `--font-label` | EK Letra, cheia              | Subtítulos, botões, rótulos e títulos menores que 2,5rem |
| `--font-sans`  | Mona Sans                    | Texto corrido                                            |
| `--font-mono`  | Martian Mono                 | O que é teclado ou terminal: busca, atalhos e o `whoami` |

- Cada letra EK tem um peso só: não use `font-weight` diferente nem `font-stretch` nelas.
- Letras repetidas seguidas saem diferentes (duas versões por letra, trocadas pela própria fonte), para não parecer carimbo.
- A licença da Mona Sans (OFL) pede outro nome em versões modificadas, por isso "EK". O texto está em `src/fonts/OFL.txt`.
- Texto com no mínimo 14 px e parágrafos limitados a 62 caracteres (`--measure`).

## Peças a lápis

- **Moldura**: `border: 1px solid transparent; border-image: var(--frame)`. Há variações (`--frame-b`, `--frame-c`, `--frame-strong`, `--frame-small`); em grade, alterne.
- **Régua**: `background: var(--line-top)` e as outras `--line-*`, no lugar de `border-top`.
- **Hachura**: `--hatch`, `--hatch-soft` e `--hatch-strong`. `clip-path: var(--painted)` deixa irregular a borda de uma área pintada.
- **Logos de tecnologia e redes**: classe `sketch-icon`, que troca o preto chapado por contorno e hachura.
- Os SVGs de `src/styles/pencil/` são pequenos, ficam em cache e são gerados por `node scripts/pencil-kit.mjs`; não edite à mão. Quatro desenhos ficam fora do kit e não têm script, então mudam no próprio arquivo: `swipe.svg` e `palette-edge.svg`, em `src/components/`, e `rollBar.svg` e `rollBeat.svg`, em `src/sections/`.
- Rabisco sem função (estrelinha, seta aleatória, espiral) fica de fora: cada desenho conta alguma coisa.

### Mudar o traço

1. Mude os números em `docs/estilo-ek/regras.json` e em `RULES`, no `pencil.ts`; um teste confere que os dois são iguais. Cenas, ícones e teclas já saem com o traço novo.
2. Rode `node scripts/pencil-kit.mjs` para gravar de novo molduras, réguas e anéis.
3. Copie os números para o alto de `docs/estilo-ek/letras.py` e rode o script para refazer as letras.
4. Confira as hachuras com conta própria, que não acompanham `RULES`: os ladrilhos (`hatchTile`, no `pencil-kit.mjs`), os logos (`PencilDefs.tsx` e `Skills.tsx`) e o grafite da noite (`nightGraphite.ts`).

## Forma, foco e movimento

- Nada de degradê, brilho, sombra projetada, canto arredondado ou chanfro. Profundidade vem de hachura e de linha mais forte.
- Foco visível em todo elemento interativo: contorno de 2 px em `--accent`.
- Área de toque mínima de 44 px.
- Todo movimento fica dentro de `prefers-reduced-motion: no-preference`. Sem movimento ou sem JavaScript, o conteúdo inteiro aparece.
- **Nada fica em laço.** O que se move sozinho toca uma vez, por até 5 segundos, e para. Depois disso, só se a pessoa agir. Nas cenas da história, quem controla isso é `useEntrance.ts`.
- **Desenho em código, com sorteio fixo.** `pencil.ts` recebe uma semente, então servidor e navegador desenham exatamente a mesma linha, e a hidratação não reclama.

## Elementos de cada página

- **Capa** (`Hero.tsx`): o retrato a grafite aparece como se fosse riscado: a imagem já está lá, coberta de papel, e cada volta da mão tira uma faixa. O nome é digitado com um erro proposital, apagado e corrigido (`typingScript.ts`), uma vez por visita. Só o nome espera: cargo, resumo e botões aparecem de imediato, porque o recrutador precisa deles primeiro. O campo “Para onde você quer ir?” abre a busca rápida.
- **Teclado de projetos** (`ProjectKeys.tsx`): a base da capa. Os três projetos em destaque e a lista completa aparecem na primeira tela, sem rolar, porque um recrutador precisa ver um projeto em até 10 segundos. As teclas brancas têm todas o mesmo tamanho, como em qualquer piano, e quem garante é a grade: nunca use largura por conteúdo ali. No celular as teclas viram linhas. Quando o nome termina de ser digitado, elas se pressionam em sequência, uma vez por visita. O valor mostrado é o primeiro resultado do projeto. O desenho das teclas é o mesmo do piano da página Sobre (`keyDrawing.tsx`).
- **Linha de produção** (`Highlights.tsx`, `ProductionLine.tsx`, `line*.ts`): os resultados em destaque viram estações de uma fábrica vista de lado: papéis entram numa máquina e saem caixas laranja. Pessoas viram mesas com computador; os outros resultados alternam entre máquina e pilha de papel. A quantidade de luzes, mesas ou maços é o próprio número do resultado, até 25 peças; resultado sem número usa 12 (6 mesas, no caso de equipe), só para preencher o desenho. A posição na linha (`--s`) sai da rolagem, e o CSS monta as peças a partir dela.
- **Página inicial em cenas** (`HomePage.tsx`, `useJourney.ts`, `journey.css`): um giro da roda, um gesto ou uma tecla toca a cena inteira até a próxima parada. A capa vira uma folha que cai na esteira, a linha anda de uma estação à outra e a última caixa cai na moita do convite. O desenho sai sempre da posição da rolagem, então a barra, o foco do teclado e o botão de voltar funcionam como em qualquer página. Sem JavaScript, com movimento reduzido ou em janela com menos de 34rem de altura, as três seções aparecem paradas, uma embaixo da outra.
- **Projetos** (`Projects.tsx`): nomes grandes em letra de linha, com uma ficha torta ao lado que mostra o projeto em foco. Ao passar o mouse, o nome é marcado com lápis laranja, linha por linha.
- **Detalhe de projeto** (`ProjectPage.tsx`): o resultado abre a página, a imagem principal vem numa folha só dela, a ficha técnica fica fixa ao lado e, no texto, vêm o método de trabalho (quando houver) e o processo.
- **Experiência** (`Experience.tsx`): a mesa desenhada no topo (`experienceDesk.ts`) conta a mudança de função: pastas e máquina de somar de um lado, notebook com código do outro.
- **Habilidades** (`Skills.tsx`): inventário de ícones navegável pelas setas; a ficha mostra em que projetos cada item foi usado, calculado a partir das tecnologias da ficha e do processo. O ícone de cada nome vem de `lib/techIcons.ts`; um nome novo, ainda sem ícone próprio, usa o genérico.
- **Cursos** (`Education.tsx`): cada curso é uma nota num piano roll; a largura é a carga horária e a posição é a soma das anteriores.
- **História** (`sections/story/`): os interesses contados como uma peça de piano, na página Sobre. Cada movimento tem uma cena, e o andamento acelera de uma para a outra: a palavra do andamento se inclina mais a cada movimento. As colunas são as mesmas da apresentação, logo acima, para a página inteira se alinhar por uma linha só.
  - Piano (`PianoScene.tsx`, `Piano.tsx`): toca de verdade (WebAudio), por clique, toque ou teclado. O som só começa por ação do visitante.
  - Noite (`NightScene.tsx`): o retrato de um arqueiro furtivo, então a paisagem parece vazia. A luz do ponteiro, do toque ou do botão abre uma janela no grafite, e embaixo dela o mesmo desenho aparece em papel branco. Um olho mostra se o arqueiro foi detectado.
  - Cidade (`CityScene.tsx`): uma rodovia parada e a fila que dá para seguir até a origem, um bairro com uma única saída. O laranja fica só na fila e no alfinete.
  - Pista (`TrackScene.tsx`): corrida vista de cima, em volta do texto. O carro dá uma volta ao entrar na tela e outra a cada clique no botão.
  - Flechadas (decisão 017): noite, cidade e pista escondem um alvo para o cursor, um botão transparente por cima do desenho. A reação toca uma vez e a mensagem toma o lugar da legenda, com o espaço já reservado. Quem cuida de cada uma: `nightEscape.tsx` (os esconderijos e a fuga), `cityTraffic.ts` (a fila que anda carro por carro) e `trackSkid.ts` (a derrapagem e a volta à pista). Em telas estreitas, a noite tem uma câmera que acompanha o arqueiro.
- **Recortes de papel** (`PaperCut.tsx`, `src/styles/pencil/paper.webp`): formas geométricas de papel de desenho, com grão, atrás de um desenho. São os únicos lugares com textura; a página é branca e lisa. Nunca ficam atrás de texto nem soltos como enfeite. Em HTML, `PaperCut` com uma das quatro formas; dentro de um SVG, um polígono com `PaperPattern`.
- **Convite** (`StoryTeaser.tsx`): na página inicial, uma frase leva à história, com dois olhos que se abrem numa moita (`Bush.tsx`).
- **Contato** (`Contact.tsx`, `TinPhone.tsx`): um telefone de lata; o barbante laranja se desenha uma vez e liga as duas pontas.
- **Página não encontrada** (`NotFoundPage.tsx`): a mesma moita, vazia, e a raposa saindo de trás dela. A raposa é um desenho original do Eduardo, de 2020.
- **Próxima página** (`NextPage.tsx`): convite no fim de cada página, na ordem do menu.

## Cursor

O cursor é a flecha do arqueiro furtivo da história (`src/cursor/`). Quem visita o site a carrega desde a primeira página e encontra o dono dela na cena da noite.

- **Parada**, aponta para cima e para a esquerda, como a seta comum. **Em movimento**, gira e voa para onde o mouse vai. A ponta nunca sai do ponto exato do clique.
- **Acende** sobre o que é clicável. Um elemento que precise dela acesa sem ser link nem botão usa `data-cursor="lit"`.
- **Botão apertado**: ela recua e um arco conjurado se arma em volta. **Ao soltar**, acerta o alvo: uma onda, algumas faíscas e a cauda vibra.
- Em campos de texto e sobre a barra de rolagem, vale o cursor do sistema.
- São duas camadas. Os SVGs entram como cursor nativo pelos tokens `--cursor-default` e `--cursor-action` (`tokens.css`), e isso já basta sem JavaScript ou com movimento reduzido. Com mouse, `main.tsx` carrega `arrowCursor.ts`, que esconde o cursor nativo e anima a flecha. Nos estilos, use sempre os tokens, nunca `cursor: pointer`.
- Os três SVGs (`arrow.svg`, `arrow-lit.svg`, `bow.svg`) têm a ponta em (2, 2). Os dois primeiros não podem passar de 32 × 32: acima disso, o navegador troca o cursor pela seta comum perto das bordas da janela.
- Telas de toque e quem pede mais contraste ficam com o cursor do sistema. Quem preferir voltar a ele acha a opção na busca rápida, e a escolha fica guardada no navegador.

## Busca rápida

`src/components/CommandPalette.tsx`: abre com Ctrl K (⌘K no Mac), pelo botão do cabeçalho ou pela capa. Lista páginas, projetos, currículo, troca de idioma, e-mail e links, e filtra por nome, grupo e destino (digitar `/en` ou `/projetos` funciona). Usa o `<dialog>` nativo com combobox e listbox acessíveis. É a parte preferida do dono do site, por isso manteve a cara de terminal, agora sobre papel coberto de grafite, com os riscos passando um pouco da borda. Os textos ficam em `site.palette`.

## Seletor de idioma

`src/components/LanguageSwitch.tsx`: um switch (`role="switch"`) com as bandeiras do Brasil e dos EUA. Desligado é português e ligado é inglês. Troca com clique, toque, teclado (Espaço ou Enter) ou arrastando o anel até a outra bandeira, e mantém a página e a seção atuais.

## Imagem de compartilhamento

`public/og-image.png` (1200 × 630): nome em letra de bloco, cargo e o retrato, sobre papel branco. É referenciada em `og:image` e `twitter:image` pelo pré-render quando `SITE_URL` está definido.
