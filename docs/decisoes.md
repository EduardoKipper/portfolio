# Decisões

## 001 · Site estático com Vite, React e TypeScript (02/10/2026)

O portfólio é uma SPA estática. Não há necessidade de servidor próprio: o conteúdo muda pouco e é publicado por build.

## 002 · Idiomas por prefixo de URL (02/10/2026)

Português na raiz e inglês em `/en`, com o segmento da rota de projeto traduzido. Cada idioma tem URL própria, o que permite compartilhar links e indexar as duas versões.

## 003 · Painel admin com Decap CMS via Git (02/10/2026)

Escolhido pelo usuário entre Decap CMS, Supabase com admin próprio e adiar o admin.

- O painel fica em `/admin` e grava os arquivos de `src/content/` diretamente no repositório, com login pelo GitHub.
- Cada edição vira um commit, então há histórico e reversão; a publicação acontece no próximo build.
- Mantém o site estático e sem custo de backend.
- Substitui o trecho da especificação que dispensava painel administrativo na primeira versão.

## 004 · oxlint em vez de ESLint (02/10/2026)

O modelo atual do Vite já vem com oxlint, que é mais rápido e cobre as regras de React e TypeScript necessárias.

## 005 · Hospedagem no GitHub Pages via Actions (02/10/2026) · substituída pela 008

Pedido do usuário. Publicação gratuita a partir do próprio repositório, com deploy a cada push no `main`.

- Consequência para o painel admin (etapa 5): o Decap CMS com backend GitHub precisa de um serviço de autenticação OAuth, que o GitHub Pages não oferece. Será preciso um pequeno proxy OAuth externo (por exemplo, um Cloudflare Worker gratuito) ou mover a hospedagem para um serviço que já o forneça.
- Rotas profundas eram atendidas pelo `404.html`; desde a decisão 007, cada página tem HTML próprio.

## 006 · Sveltia CMS no lugar do Decap (02/10/2026)

O Sveltia CMS é o sucessor compatível do Decap: usa o mesmo formato de `config.yml`, também grava no repositório e permite login com token pessoal do GitHub. Isso elimina o serviço OAuth que o Decap exigiria no GitHub Pages (decisão 005). Detalhes de uso em [painel admin](painel-admin.md).

## 007 · Pré-renderização das páginas (02/10/2026)

Cada página é gerada como HTML estático no build e hidratada no navegador, sem framework adicional: um build SSR do Vite e um script (`scripts/prerender.mjs`). Assim cada endereço responde 200, com título, descrição, canonical e `hreflang` próprios, o que melhora indexação e prévias de links nas duas línguas.

## 008 · Hospedagem no Cloudflare Workers com domínio próprio (16/12/2026)

Pedido do usuário, que registrou o domínio `edukipper.dev` no Cloudflare. Substitui a decisão 005.

- O Cloudflare Workers Builds gera e publica o site a cada push no `main`; o `wrangler.jsonc` serve `dist/` como assets estáticos.
- O GitHub Pages foi desligado para não haver uma cópia do site em outro endereço competindo na indexação.
- O GitHub Actions continua rodando as checagens em pushes e pull requests, mas não publica mais.

## 009 · Visual de terminal com Martian Mono e Motion (16/12/2026) · visual substituído pela 012

Pedido do usuário, que achou o visual anterior genérico e quis uma página com mais movimento. Escolheu a direção "terminal / brutalista", a troca de fonte e a biblioteca Motion. Detalhes em [identidade visual](identidade-visual.md).

- Mantém a paleta Noite Âmbar com valores mais contrastados: fundo preto, Âmbar `#FF8A1F`, Marfim e Névoa mais quentes. Os resultados passam do verde Sálvia, que ficava apagado ao lado do Âmbar, para um Verde fósforo `#50FA7B`, a cor de "sucesso" do terminal.
- **Martian Mono** (`@fontsource-variable/martian-mono`) substitui a Inter. É monoespaçada, combina com a linguagem de terminal e tem eixo de largura (75–112,5 %): o texto corrido usa a largura estreita, os títulos a normal e o nome no topo a larga. Empacotada com o site, como a Inter era.
- **Motion** (`motion`) entra para dois movimentos que respondem ao visitante: o bloco que desliza até a seção em leitura no menu e o destaque da busca rápida. Os dois usam `layoutId`, que exigiria medir e animar posições à mão. Os recursos são carregados sob demanda com `LazyMotion` (cerca de 11 kB a mais no pacote inicial, comprimido) e respeitam `prefers-reduced-motion` via `MotionConfig`. Na lista de projetos o destaque deslizante foi testado e trocado por um hover simples em CSS: com linhas de alturas diferentes, ele esticava e piscava.
- O topo segue o desenho do redesign original: uma linha de comando (`eduardo@floripa:~$ whoami`), o nome digitado com um erro corrigido, a saída do comando em linhas (função, local, resumo e tecnologias) e o retrato em duotom Âmbar. Os resultados em destaque e a frase de destaque saíram do topo; os resultados continuam em cada projeto.
- A abertura e a barra de progresso de leitura são CSS puro, para não depender do JavaScript: o HTML pré-renderizado mostra tudo pronto e a animação só começa depois da hidratação.
- Busca rápida com Ctrl K / ⌘K: leva a seções, projetos, links de contato e à troca de idioma. Os textos dela ficam em `site.palette`, editáveis no painel.
- O switch de idioma com as bandeiras continua no cabeçalho, com o mesmo comportamento.

## 010 · Ícones do react-icons (16/12/2026)

Pedido do usuário. O pacote `react-icons` (conjunto Font Awesome 6, `react-icons/fa6`) cobre todos os ícones: botões, logos de redes, rodapé, detalhe de projeto e busca rápida. Substitui o Phosphor, que deixava os logos das redes feios.

- Importados de `react-icons/fa6`, com tree-shaking: só os ícones usados entram no build. Funcionam na pré-renderização.
- Sempre decorativos (`aria-hidden`); o texto ao lado dá o nome acessível. Props comuns em `src/lib/iconProps.ts`.
- Tamanhos em pixels inteiros (20 px, ou 16 px em texto pequeno), para o traço não ficar borrado.
- O logo de um link de contato vem do endereço (`LinkIcon`): LinkedIn, GitHub, WhatsApp ou um ícone de link genérico. O WhatsApp também é a ação principal do site (`WhatsappIcon`).

## 011 · Site em páginas separadas (16/12/2026)

Pedido do usuário: em vez de uma única página com rolagem, cada seção principal vira uma página com URL própria.

- Páginas: início (apresentação e resultados), `/projetos`, `/sobre` (com competências), `/experiencia` (com formação) e `/contato`, mais o detalhe de projeto que já existia. No inglês: `/en/projects`, `/en/about`, `/en/experience` e `/en/contact`. Rotas e tabela em [arquitetura](arquitetura.md).
- Cada página tem título, descrição, `h1`, alternativa de idioma e entrada no sitemap próprios (24 páginas pré-renderizadas). O menu marca a página aberta no lugar da seção em leitura; o rastreio de rolagem (`useActiveSection`) foi removido.
- Competências e formação continuam seções com âncora (`#competencias` em `/sobre`, `#formacao` em `/experiencia`); os textos do conteúdo não mudaram.
- Links antigos com âncora (`/#projetos`) deixam de levar à seção; como o site ainda não estava em uso com esses endereços, não há redirecionamento.

## 012 · Identidade Preto Piano, para recrutadores (24/12/2026)

Pedido do usuário: um visual mais profissional e com a cara dele, fugindo de só preto e laranja, com preto, laranja e **branco**. Substitui o visual da decisão 009; Motion, busca rápida e nome digitado continuam.

- Público definido: recrutadores. Cargo, resumo, currículo e projetos aparecem na primeira tela sem esperar animação.
- Referências escolhidas por ele e o que veio de cada uma: iuricode e Roxanne Cook (página clara, respiro, uma cor de destaque), JGB Pedro (foto como capa), Ken Jimmy (seção fixa que se monta com a rolagem), Rhuan Bello (habilidades como grade de ícones) e p5aholic (lista grande de projetos com identidade fixa ao lado). São referências de estrutura; nenhum desenho, texto ou código foi copiado.
- Gostos dele e onde aparecem: piano (nome da identidade, piano tocável, cursos em piano roll), jogos de fábrica e de cidade (linha de produção isométrica), RPG (inventário de habilidades), carros e corrida (ficha técnica com números grandes, preto laqueado). Todas as ilustrações são originais; jogos só são citados em texto.
- **Mona Sans** entra como fonte principal, porque uma monoespaçada no site inteiro cansava a leitura. A Martian Mono fica na busca, nas teclas e no `whoami`.
- O nome digitado e apagado e a busca Ctrl K foram mantidos a pedido dele.
- Habilidades só por categoria, no site e no currículo, sem nível de domínio.

## 013 · Currículo em PDF gerado no build (24/12/2026)

Pedido do usuário: baixar no site um currículo visual, gerado com as informações do próprio site e legível por leitores automáticos (ATS). Detalhes em [currículo](curriculo.md).

- Gerado no build, em português e inglês, e não no navegador: o arquivo tem endereço próprio, abre na hora, não pesa no site e nunca fica desatualizado, porque toda edição de conteúdo já dispara um build.
- Um PDF próprio enviado pelo painel (`site.resume.file`) continua possível e substitui o gerado.
- `pdfkit` porque gera PDF marcado (títulos, parágrafos e listas identificados), com texto real e fontes embutidas. `pdfjs-dist` entra só nos testes, que leem o PDF como um leitor de currículo leria.

## 014 · Projetos na primeira tela e a história dos interesses (29/12/2026)

Pedido do usuário: um recrutador precisa ver um projeto em até 10 segundos, e os interesses pessoais estavam "robóticos e escondidos". O plano aprovado tem três etapas; esta é a primeira.

- **A base da capa virou um teclado de projetos**: três destaques e uma tecla para a lista completa, visíveis sem rolar. As teclas brancas têm todas o mesmo tamanho, por correção dele ("piano nenhum tem teclas em tamanhos diferentes").
- **Os interesses viraram uma história**, contada como uma peça de piano: quatro movimentos que aceleram (piano, RPG, cidades, corrida) e uma coda que os liga ao trabalho. Ela sobe na página Sobre, antes das competências, e ganha um convite na página inicial.
- **Humor em graus**: leve na página inicial, nos projetos, no contato e nas mensagens; solto na história e no Sobre; nenhum no currículo em PDF, que ganhou um resumo próprio (`site.resume.summary`).
- **Nenhuma cena fica em laço**: cada uma toca uma vez ao entrar na tela, por até 5 segundos, e depois só se move se a pessoa agir. Respeita quem se distrai com movimento e quem está ali para ler.
- Os números do HUNIT Control sobre volume e tempo são aproximados, a pedido dele, e aparecem sempre com "cerca de" ou "mais de".
- As próximas etapas são os minijogos de até 30 segundos, um por movimento, e o combate com o dragão. Nada disso é anunciado no site antes de existir.

## 015 · Método de trabalho no detalhe do projeto (29/12/2026)

Pedido do usuário: mostrar no Sistema interno como a equipe trabalha com Spec-Driven Development.

- O projeto ganhou o campo opcional `method` (nome, explicação, passos e fecho), exibido entre a solução e os resultados. É um bloco à parte de `process`, que conta a evolução do projeto no tempo.
- O tamanho da equipe na ficha técnica passa a dizer o papel dele: "Liderança técnica de uma equipe de {count} pessoas".

## 016 · O cursor é uma flecha (29/12/2026)

Pedido do usuário: um cursor do mouse personalizado. A referência dele é um site em que o cursor é um peixinho que nada na direção do mouse e faz uma onda ao clicar.

- **Uma flecha de arqueiro**, porque os personagens dele no RPG sempre acabam virando arqueiros furtivos com um arco conjurado. Ela liga todas as páginas à cena da noite, onde o dono da flecha está escondido. O comportamento está em [identidade-visual.md](identidade-visual.md#cursor).
- **O cursor nativo continua existindo por baixo**: a mesma flecha, parada, como imagem de cursor em CSS. O site nunca fica sem ponteiro se o JavaScript falhar ou demorar.
- **Fora do React e carregada depois da página**: são cerca de 5 KB que não atrasam a primeira tela. O quadro só é redesenhado enquanto a flecha se move.
- **Num `popover`**, para ficar acima da busca rápida, que é um `<dialog>` modal.
- **Dá para desligar** na busca rápida. Trocar o cursor de alguém é uma liberdade grande, e quem usa um ponteiro ampliado no sistema precisa poder voltar a ele.

## 017 · Três segredos para a flecha (29/12/2026)

Pedido do usuário: já que o mouse é uma flecha, ela precisa acertar alguma coisa. Cada cena da história com desenho ganhou um alvo escondido.

- **Noite**: cada flechada no arqueiro furtivo o teleporta para outro esconderijo. A terceira é no joelho: ele diz a frase famosa de Skyrim e foge mancando.
- **Cidade**: uma flechada no círculo laranja, onde a fila começa, abre uma segunda saída no bairro e destrava o trânsito. Outra flechada trava de novo.
- **Pista**: uma flechada no carro em movimento o faz derrapar e sair da pista para a direita, ali onde ele estava. Um clique nele e ele volta. A legenda é o "na minha máquina funciona" dos programadores em versão de corrida: "nos treinos funcionava".
- **São segredos**: nenhum texto do site os anuncia. A única pista é a flecha acender sobre o alvo.
- **Alcançáveis por qualquer pessoa**: cada alvo é um botão de verdade, então toque, teclado e leitor de tela também funcionam. As mensagens tomam o lugar da legenda da cena e ficam no conteúdo (`stealth`, `traffic` e `crash`, em `home.json`).

## 018 · Tecnologias em Experiência e capa sem caso (29/12/2026)

- **As tecnologias saíram de Sobre e foram para Experiência**, entre os trabalhos e a formação, a pedido do usuário. Sobre fica com a pessoa e a história; Experiência, com o que quem recruta procura. A âncora continua `#competencias`.
- **A frase da capa não cita mais um caso.** A capa diz o que Eduardo faz, sem autoelogio, e os resultados aparecem logo abaixo, em cada projeto.

## 019 · Resultados sem números (30/12/2026)

- **Os resultados dos projetos são contados em palavras, sem valores, volumes nem horas.** São dados da empresa, cobertos por termo de confidencialidade. O site diz o que mudou (retorno financeiro, agilidade, menos trabalho manual), e o currículo em PDF acompanha, porque sai do mesmo conteúdo.
- O resultado do sistema interno virou "Gerenciamento de equipe". O tamanho da equipe continua só na apresentação, na experiência e na ficha do projeto.
- A história da cidade, em Sobre, perdeu os volumes e a piada com preguiça, palavra negativa demais para um portfólio.

## 020 · Desenvolvedor de Sistemas (30/12/2026)

- **Eduardo é oficialmente Desenvolvedor de Sistemas na Rede Andrade desde dezembro de 2026.** O site e o currículo o apresentam primeiro como desenvolvedor.
- **O financeiro vira experiência anterior, não identidade.** Continua como diferencial na apresentação, no resumo do currículo e num cargo próprio em Experiência, onde ficam os trabalhos feitos naquele período.
- O título de Sobre passa a ser "Prazer, Eduardo.", no lugar da piada com o financeiro, e o das competências vira "Stack e tecnologias".
