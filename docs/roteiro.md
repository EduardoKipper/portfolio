# Roteiro

1. **Fundação** ✓: Vite + React + TypeScript, lint, formatação, testes, rotas por idioma e esta documentação.
2. **Tokens de design** ✓: paleta Noite Âmbar, tipografia e espaçamento como variáveis CSS; foco visível e movimento reduzido.
3. **Conteúdo e i18n** ✓: modelar todas as seções da especificação em `src/content/`, com validação de schema, alternância de idioma e tradução para o inglês.
4. **Seções e projetos** ✓: cabeçalho, apresentação, resultados, projetos, sobre, experiência, competências, formação, contato, rodapé e detalhe dos projetos (o app móvel e o sistema interno são o mesmo software e formam um projeto só).
5. **Painel admin** ✓: Sveltia CMS em `/admin` editando PT e EN.
6. **Qualidade e publicação** ✓: testes de acessibilidade, metadados por idioma, sitemap e pré-renderização das rotas.

Publicação contínua ✓: CI pelo GitHub Actions; deploy em `https://edukipper.dev` pelo Cloudflare Workers (antes, GitHub Pages).

7. **Identidade Preto Piano e currículo** ✓: visual novo para recrutadores, currículo em PDF gerado do conteúdo, inventário de habilidades e piano.
8. **Personalidade** (decisão 014):
   1. Projetos na primeira tela e história dos interesses ✓
   2. Um minijogo de até 30 segundos por movimento da história: piano, arqueiro, trânsito e corrida
   3. Combate escondido com o dragão, por classes (bardo, arqueiro, guerreiro e conjurador)

   Cursor em forma de flecha (decisão 016) e um segredo para ela em cada cena (decisão 017) ✓, adiantados a pedido dele. Os segredos do arqueiro e do trânsito já cobrem parte da etapa 2.

## Pendências que dependem de material

- Fotos da apresentação e do "Sobre", otimizadas em WebP/AVIF (enviar pelo painel, em `photo`).
- Capturas de tela e links de repositório ou demonstração dos projetos, quando puderem ser publicados.
- Confirmar que vínculo atual, disponibilidade e links de contato continuam válidos.
