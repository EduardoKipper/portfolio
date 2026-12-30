# Decisões

## 001 · Site estático com Vite, React e TypeScript (02/10/2026)

O portfólio é uma SPA estática. Não há necessidade de servidor próprio: o conteúdo muda pouco e é publicado por build.

## 002 · Idiomas por prefixo de URL (02/10/2026)

Português na raiz e inglês em `/en`, com o segmento da rota de projeto traduzido. Cada idioma tem URL própria, o que permite compartilhar links e indexar as duas versões.

## 003 · Painel admin com Decap CMS via Git (02/10/2026)

Alternativas consideradas: Supabase com admin próprio e adiar o admin.

- O painel fica em `/admin` e grava os arquivos de `src/content/` diretamente no repositório, com login pelo GitHub.
- Cada edição vira um commit, então há histórico e reversão; a publicação acontece no próximo build.
- Mantém o site estático e sem custo de backend.

## 004 · oxlint em vez de ESLint (02/10/2026)

O modelo atual do Vite já vem com oxlint, que é mais rápido e cobre as regras de React e TypeScript necessárias.

## 005 · Hospedagem no GitHub Pages via Actions (02/10/2026) · substituída pela 008

Publicação gratuita a partir do próprio repositório, com deploy a cada push no `main`.

- Consequência para o painel admin (etapa 5): o Decap CMS com backend GitHub precisa de um serviço de autenticação OAuth, que o GitHub Pages não oferece. Será preciso um pequeno proxy OAuth externo (por exemplo, um Cloudflare Worker gratuito) ou mover a hospedagem para um serviço que já o forneça.
- Rotas profundas eram atendidas pelo `404.html`; desde a decisão 007, cada página tem HTML próprio.

## 006 · Sveltia CMS no lugar do Decap (02/10/2026)

O Sveltia CMS é o sucessor compatível do Decap: usa o mesmo formato de `config.yml`, também grava no repositório e permite login com token pessoal do GitHub. Isso elimina o serviço OAuth que o Decap exigiria no GitHub Pages (decisão 005). Detalhes de uso em [painel admin](painel-admin.md).

## 007 · Pré-renderização das páginas (02/10/2026)

Cada página é gerada como HTML estático no build e hidratada no navegador, sem framework adicional: um build SSR do Vite e um script (`scripts/prerender.mjs`). Assim cada endereço responde 200, com título, descrição, canonical e `hreflang` próprios, o que melhora indexação e prévias de links nas duas línguas.

## 008 · Hospedagem no Cloudflare Workers com domínio próprio (16/12/2026)

O domínio `edukipper.dev` está registrado no Cloudflare, que passa a publicar o site. Substitui a decisão 005.

- O Cloudflare Workers Builds gera e publica o site a cada push no `main`; o `wrangler.jsonc` serve `dist/` como assets estáticos.
- O GitHub Pages foi desligado para não haver uma cópia do site em outro endereço competindo na indexação.
- O GitHub Actions continua rodando as checagens em pushes e pull requests, mas não publica mais.

## 009 · Visual de terminal com Martian Mono e Motion (16/12/2026) · visual substituído pela 012

O visual anterior era genérico e parado. A nova direção é "terminal / brutalista", com outra fonte e a biblioteca Motion. Detalhes em [identidade visual](identidade-visual.md).

- Mantém a paleta Noite Âmbar com valores mais contrastados: fundo preto, Âmbar `#FF8A1F`, Marfim e Névoa mais quentes. Os resultados passam do verde Sálvia, que ficava apagado ao lado do Âmbar, para um Verde fósforo `#50FA7B`, a cor de "sucesso" do terminal.
- **Martian Mono** (`@fontsource-variable/martian-mono`) substitui a Inter. É monoespaçada, combina com a linguagem de terminal e tem eixo de largura (75–112,5 %): o texto corrido usa a largura estreita, os títulos a normal e o nome no topo a larga. Empacotada com o site, como a Inter era.
- **Motion** (`motion`) entra para dois movimentos que respondem ao visitante: o bloco que desliza até a seção em leitura no menu e o destaque da busca rápida. Os dois usam `layoutId`, que exigiria medir e animar posições à mão. Os recursos são carregados sob demanda com `LazyMotion` (cerca de 11 kB a mais no pacote inicial, comprimido) e respeitam `prefers-reduced-motion` via `MotionConfig`. Na lista de projetos o destaque deslizante foi testado e trocado por um hover simples em CSS: com linhas de alturas diferentes, ele esticava e piscava.
- O topo segue o desenho do redesign original: uma linha de comando (`eduardo@floripa:~$ whoami`), o nome digitado com um erro corrigido, a saída do comando em linhas (função, local, resumo e tecnologias) e o retrato em duotom Âmbar. Os resultados em destaque e a frase de destaque saíram do topo; os resultados continuam em cada projeto.
- A abertura e a barra de progresso de leitura são CSS puro, para não depender do JavaScript: o HTML pré-renderizado mostra tudo pronto e a animação só começa depois da hidratação.
- Busca rápida com Ctrl K / ⌘K: leva a seções, projetos, links de contato e à troca de idioma. Os textos dela ficam em `site.palette`, editáveis no painel.
- O switch de idioma com as bandeiras continua no cabeçalho, com o mesmo comportamento.

## 010 · Ícones do react-icons (16/12/2026)

O pacote `react-icons` (conjunto Font Awesome 6, `react-icons/fa6`) cobre todos os ícones: botões, logos de redes, rodapé, detalhe de projeto e busca rápida. Substitui o Phosphor, que deixava os logos das redes feios.

- Importados de `react-icons/fa6`, com tree-shaking: só os ícones usados entram no build. Funcionam na pré-renderização.
- Sempre decorativos (`aria-hidden`); o texto ao lado dá o nome acessível. Props comuns em `src/lib/iconProps.ts`.
- Tamanhos em pixels inteiros (20 px, ou 16 px em texto pequeno), para o traço não ficar borrado.
- O logo de um link de contato vem do endereço (`LinkIcon`): LinkedIn, GitHub, WhatsApp ou um ícone de link genérico. O WhatsApp também é a ação principal do site (`WhatsappIcon`).

## 011 · Site em páginas separadas (16/12/2026)

Em vez de uma única página com rolagem, cada seção principal vira uma página com URL própria.

- Páginas: início (apresentação e resultados), `/projetos`, `/sobre` (com competências), `/experiencia` (com formação) e `/contato`, mais o detalhe de projeto que já existia. No inglês: `/en/projects`, `/en/about`, `/en/experience` e `/en/contact`. Rotas e tabela em [arquitetura](arquitetura.md).
- Cada página tem título, descrição, `h1`, alternativa de idioma e entrada no sitemap próprios (24 páginas pré-renderizadas). O menu marca a página aberta no lugar da seção em leitura; o rastreio de rolagem (`useActiveSection`) foi removido.
- Competências e formação continuam seções com âncora (`#competencias` em `/sobre`, `#formacao` em `/experiencia`); os textos do conteúdo não mudaram.
- Links antigos com âncora (`/#projetos`) deixam de levar à seção; como o site ainda não estava em uso com esses endereços, não há redirecionamento.

## 012 · Identidade Preto Piano, para recrutadores (24/12/2026)

Um visual mais profissional e pessoal, com preto, laranja e **branco**, em vez de só preto e laranja. Substitui o visual da decisão 009; Motion, busca rápida e nome digitado continuam.

- Público definido: recrutadores. Cargo, resumo, currículo e projetos aparecem na primeira tela sem esperar animação.
- Referências e o que veio de cada uma: iuricode e Roxanne Cook (página clara, respiro, uma cor de destaque), JGB Pedro (foto como capa), Ken Jimmy (seção fixa que se monta com a rolagem), Rhuan Bello (habilidades como grade de ícones) e p5aholic (lista grande de projetos com identidade fixa ao lado). São referências de estrutura; nenhum desenho, texto ou código foi copiado.
- Gostos pessoais e onde aparecem: piano (nome da identidade, piano tocável, cursos em piano roll), jogos de fábrica e de cidade (linha de produção isométrica), RPG (inventário de habilidades), carros e corrida (ficha técnica com números grandes, preto laqueado). Todas as ilustrações são originais; jogos só são citados em texto.
- **Mona Sans** entra como fonte principal, porque uma monoespaçada no site inteiro cansava a leitura. A Martian Mono fica na busca, nas teclas e no `whoami`.
- Habilidades só por categoria, no site e no currículo, sem nível de domínio.

## 013 · Currículo em PDF gerado no build (24/12/2026)

O site oferece um currículo visual, gerado com as informações do próprio site e legível por leitores automáticos (ATS). Detalhes em [currículo](curriculo.md).

- Gerado no build, em português e inglês, e não no navegador: o arquivo tem endereço próprio, abre na hora, não pesa no site e nunca fica desatualizado, porque toda edição de conteúdo já dispara um build.
- Um PDF próprio enviado pelo painel (`site.resume.file`) continua possível e substitui o gerado.
- `pdfkit` porque gera PDF marcado (títulos, parágrafos e listas identificados), com texto real e fontes embutidas. `pdfjs-dist` entra só nos testes, que leem o PDF como um leitor de currículo leria.

## 014 · Projetos na primeira tela e a história dos interesses (29/12/2026)

Um recrutador precisa ver um projeto em até 10 segundos, e os interesses pessoais estavam escondidos. O plano tem três etapas; esta é a primeira.

- **A base da capa virou um teclado de projetos**: três destaques e uma tecla para a lista completa, visíveis sem rolar. As teclas brancas têm todas o mesmo tamanho, como em qualquer piano.
- **Os interesses viraram uma história**, contada como uma peça de piano: quatro movimentos que aceleram (piano, RPG, cidades, corrida) e uma coda que os liga ao trabalho. Ela sobe na página Sobre, antes das competências, e ganha um convite na página inicial.
- **Humor em graus**: leve na página inicial, nos projetos, no contato e nas mensagens; solto na história e no Sobre; nenhum no currículo em PDF, que ganhou um resumo próprio (`site.resume.summary`).
- **Nenhuma cena fica em laço**: cada uma toca uma vez ao entrar na tela, por até 5 segundos, e depois só se move se a pessoa agir. Respeita quem se distrai com movimento e quem está ali para ler.
- As próximas etapas são os minijogos de até 30 segundos, um por movimento, e o combate com o dragão. Nada disso é anunciado no site antes de existir.

## 015 · Método de trabalho no detalhe do projeto (29/12/2026)

O Sistema interno mostra como a equipe trabalha com Spec-Driven Development.

- O projeto ganhou o campo opcional `method` (nome, explicação, passos e fecho), exibido entre a solução e os resultados. É um bloco à parte de `process`, que conta a evolução do projeto no tempo.
- O tamanho da equipe na ficha técnica passa a dizer o papel exercido: "Liderança técnica de uma equipe de {count} pessoas".

## 016 · O cursor é uma flecha (29/12/2026)

O site ganhou um cursor próprio. A referência é um site em que o cursor é um peixinho que nada na direção do mouse e faz uma onda ao clicar.

- **Uma flecha de arqueiro**, porque meus personagens de RPG sempre acabam virando arqueiros furtivos com um arco conjurado. Ela liga todas as páginas à cena da noite, onde o dono da flecha está escondido. O comportamento está em [identidade-visual.md](identidade-visual.md#cursor).
- **O cursor nativo continua existindo por baixo**: a mesma flecha, parada, como imagem de cursor em CSS. O site nunca fica sem ponteiro se o JavaScript falhar ou demorar.
- **Fora do React e carregada depois da página**: são cerca de 5 KB que não atrasam a primeira tela. O quadro só é redesenhado enquanto a flecha se move.
- **Num `popover`**, para ficar acima da busca rápida, que é um `<dialog>` modal.
- **Dá para desligar** na busca rápida. Trocar o cursor de alguém é uma liberdade grande, e quem usa um ponteiro ampliado no sistema precisa poder voltar a ele.

## 017 · Três segredos para a flecha (29/12/2026)

Já que o mouse é uma flecha, ela precisa acertar alguma coisa. Cada cena da história com desenho ganhou um alvo escondido.

- **Noite**: cada flechada no arqueiro furtivo o teleporta para outro esconderijo. A terceira é no joelho: ele diz a frase famosa de Skyrim e foge mancando.
- **Cidade**: uma flechada no círculo laranja, onde a fila começa, abre uma segunda saída no bairro e destrava o trânsito. Outra flechada trava de novo.
- **Pista**: uma flechada no carro em movimento o faz derrapar e sair da pista para a direita, ali onde ele estava. Um clique nele e ele volta. A legenda é o "na minha máquina funciona" dos programadores em versão de corrida: "nos treinos funcionava".
- **São segredos**: nenhum texto do site os anuncia. A única pista é a flecha acender sobre o alvo.
- **Alcançáveis por qualquer pessoa**: cada alvo é um botão de verdade, então toque, teclado e leitor de tela também funcionam. As mensagens tomam o lugar da legenda da cena e ficam no conteúdo (`stealth`, `traffic` e `crash`, em `home.json`).

## 018 · Tecnologias em Experiência e capa sem caso (29/12/2026)

- **As tecnologias saíram de Sobre e foram para Experiência**, entre os trabalhos e a formação. Sobre fica com a pessoa e a história; Experiência, com o que quem recruta procura. A âncora continua `#competencias`.
- **A frase da capa não cita mais um caso.** A capa diz o que eu faço, e os resultados aparecem logo abaixo, em cada projeto.

## 019 · Resultados em palavras (30/12/2026)

- **Os resultados dos projetos são contados em palavras.** O site diz o que mudou (retorno financeiro, agilidade, menos trabalho manual), e o currículo em PDF acompanha, porque sai do mesmo conteúdo.
- O resultado do sistema interno virou "Gerenciamento de equipe". O tamanho da equipe continua só na apresentação, na experiência e na ficha do projeto.

## 020 · Desenvolvedor de Sistemas (30/12/2026)

- **Desde dezembro de 2026, o cargo é Desenvolvedor de Sistemas.** O site e o currículo me apresentam primeiro como desenvolvedor.
- O financeiro entra como experiência anterior na apresentação, no resumo do currículo e num cargo próprio em Experiência, onde ficam os trabalhos feitos naquele período.
- O título de Sobre passa a ser "Prazer, Eduardo.", e o das competências vira "Stack e tecnologias".

## 021 · A cidade no meu traço (30/12/2026)

- **A versão isométrica saiu.** Blocos isométricos são um visual que qualquer ferramenta gera. A cidade agora é um desenho a lápis, visto de lado.
- **O traço é medido, não inventado.** Largura, falhas, pressão e hachura vêm de três desenhos que fiz em 2020. Os números estão em `docs/estilo-ek/`, e um teste confere que o código usa os mesmos.
- **O telhado é de cidade**: caixa d'água, varal e antena. O grifo original chegou a ficar ali e saiu, porque não combinava com a cena.
- **O trânsito não mudou.** A fila, a flechada e a segunda saída funcionam como antes; a saída nova virou uma ponte.

## 022 · O site inteiro no meu traço (30/12/2026)

A cidade a lápis deu ao site uma cara que é minha. O resto ainda era preto laqueado, e as duas coisas brigavam. Agora tudo é desenhado com o mesmo traço. Substitui a Preto Piano (decisão 012), inclusive nas cenas; a estrutura das páginas e os textos continuam.

- **Uma folha branca e dois lápis**: grafite para tudo, laranja para um destaque por vez. Saíram os painéis pretos, os degradês, os brilhos e os cantos chanfrados. Só a noite e a busca rápida continuam escuras, como papel coberto de grafite.
- **As letras também são desenhadas.** Três versões da Mona Sans (contorno hachurado, linha e cheia) passaram pelas mesmas medidas do traço. O texto corrido continua na Mona Sans comum, porque precisa ser lido rápido.
- **O retrato da capa é um desenho a grafite**, no lugar da foto. Uma versão feita por algoritmo foi testada e descartada: o rosto ficava estranho.
- **Um motor para as linhas.** `pencil.ts` desenha as cenas e os ícones, e `scripts/pencil-kit.mjs` usa o mesmo código para gravar molduras e réguas. As letras repetem os números em Python, e as hachuras de ladrilho e dos logos têm contas próprias. O passo a passo para mudar o traço está em [identidade visual](identidade-visual.md#mudar-o-traço).
- **Leitura vence textura.** Atrás de texto, a pintura tem risco e fundo quase do mesmo tom. A primeira versão do botão laranja era listrada e atrapalhava a letra.
- **Leve por escolha.** Nada de biblioteca de desenho nem filtro SVG nas cenas: tudo é linha comum, com sorteio de semente fixa, igual no servidor e no navegador.

## 023 · A página inicial em cenas (30/12/2026)

A linha de produção andava aos poucos com a rolagem, e a capa e o convite ficavam fora dela. Agora a página inicial é uma história só: a capa é uma folha, a folha cai na esteira, a esteira passa pelos resultados e a última caixa cai na moita do convite. As referências de ritmo são wtower.ru e prevint.pt; nenhum desenho, texto ou código foi copiado.

- **Um giro, uma cena.** A roda, o dedo ou o teclado toca a cena inteira até a próxima parada. Girar várias vezes seguidas não pula etapa; insistir depois de meio segundo só acelera.
- **A rolagem continua sendo a da página.** Nesses sites a página fica travada e o teclado, a barra e o botão de voltar deixam de funcionar. Aqui o desenho sai da posição da rolagem, e a animação só leva a rolagem até a parada.
- **Quem não quer movimento não perde nada.** Com movimento reduzido, sem JavaScript ou em janela baixa, as três seções aparecem paradas, uma embaixo da outra.
- **Leve por escolha.** Nada de 3D nem de biblioteca de animação: são os mesmos desenhos em SVG. Só as estações em cena são desenhadas a cada quadro.
- **As outras páginas rolam do mesmo jeito, como folhas empilhadas.** Um giro traz a próxima folha por cima da anterior (`useSheets.ts`): uma por parte na Sobre, uma por cargo na Experiência, os destaques e os outros em Projetos, e abertura, texto e convite em cada projeto. O Contato é uma folha só. Folha mais alta que a tela anda em passos, e texto comprido rola livre por dentro, porque ler aos saltos cansa. Cada gesto do dedo anda uma parada, e um gesto no meio da troca não se perde. O código da roda, do dedo e do teclado é um só (`sceneScroll.ts`).

## 024 · Recortes de papel (30/12/2026)

- **A textura fica só nos recortes.** São formas geométricas de papel de desenho, com grão e fibras, atrás do retrato, das estações da linha, da moita, das latas do contato, da mesa da experiência e da 404. O resto da página continua branco e liso.
- **Todo recorte está atrás de um desenho, e nunca atrás de um texto.** Forma solta, só para enfeitar, não entra.
- **O retrato foi recortado** para o rosto continuar branco: com o papel por baixo do desenho inteiro, o grão parecia estar na pele.
- **Um ladrilho de 10 kB** para o site todo, gerado por `docs/estilo-ek/papel.py`, sem filtro no navegador.

## 025 · O dragão do rodapé (30/12/2026)

O rodapé dizia "Nenhum dragão foi ferido na criação deste site. Ainda." A última palavra agora é um botão, e o dragão acorda.

- **Continua sendo um segredo.** Nada na página anuncia o jogo: só o risco laranja embaixo de "Ainda." e um comando que a busca mostra a quem procura por "dragão" ou "rpg". Quem está avaliando o portfólio não esbarra nele.
- **Quatro classes, quatro jeitos de jogar.** O guerreiro apara na hora certa, o arqueiro mira a escama que falta, o feiticeiro repete runas e o bardo toca uma canção de ninar. Trocar de classe é trocar de jogo, e não de roupa.
- **Curto.** Quatro acertos vencem e três erros perdem, em cerca de meio minuto. Só o acerto deixa a rodada seguinte mais difícil.
- **O rodapé conta como terminou.** Com o bardo, nenhum dragão se fere e a frase continua verdadeira.
- **Só pesa para quem joga.** Desenhos, regras e textos ficam em `src/dragon` e são baixados no clique. Os textos não passam pelo painel, porque não falam do portfólio.
- **Dá para jogar sem movimento e sem mouse.** Com movimento reduzido, nada desliza: os sinais aparecem no lugar, com mais tempo. Tudo funciona no teclado e no toque.
- **A canção é a de ninar de Brahms**, em domínio público, no mesmo som do piano da página Sobre.
- **Os sons nascem no navegador.** Espada, arco, runas e a voz do dragão são receitas de osciladores e ruído em `src/dragon/sounds.ts`, sem arquivo para baixar nem licença para cuidar. Só tocam depois de um clique, e sair da luta corta o que estiver soando. O botão de mudo cala tudo, inclusive o bardo, e a escolha fica guardada.
