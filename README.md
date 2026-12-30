<div align="center">

# Eduardo Kipper · Portfólio

Site pessoal com projetos, experiência e currículo em PDF, em português e inglês.

### [edukipper.dev](https://edukipper.dev)

[![CI](https://github.com/EduardoKipper/portfolio/actions/workflows/ci.yml/badge.svg)](https://github.com/EduardoKipper/portfolio/actions/workflows/ci.yml)
![React 19](https://img.shields.io/badge/React-19-0a0a0c?logo=react)
![TypeScript 6](https://img.shields.io/badge/TypeScript-6-0a0a0c?logo=typescript)
![Vite 8](https://img.shields.io/badge/Vite-8-0a0a0c?logo=vite)
![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-0a0a0c?logo=cloudflare)

<a href="https://edukipper.dev"><img src="docs/imagens/inicio.webp" alt="Página inicial desenhada a lápis: nome em letra de bloco, retrato a grafite e os projetos em destaque como teclas de um piano" width="100%" /></a>

</div>

> **In English:** this is the source code of my portfolio, built with React, TypeScript and Vite. The site is available in English at [edukipper.dev/en](https://edukipper.dev/en/). Code comments and docs are in Portuguese.

## O que tem aqui

- **Páginas estáticas, com React por cima.** Cada endereço é gerado no build como HTML completo, com título, descrição e metadados próprios, e o React assume no navegador.
- **Dois idiomas.** Português na raiz e inglês em `/en`, com endereços traduzidos. Um teste garante que os dois têm os mesmos campos.
- **Currículo em PDF gerado do conteúdo.** Editou um texto do site, o próximo build já sai com o currículo atualizado, legível por leitores automáticos (ATS).
- **Painel de edição sem servidor.** Em `/admin`, o Sveltia CMS grava cada mudança como um commit.
- **Acessibilidade testada.** axe-core nas páginas principais, contraste das cores conferido em teste, navegação por teclado e respeito a quem prefere menos movimento.
- **Desenhado a lápis, em código.** Letras, botões, linhas e cenas usam o mesmo traço, medido em desenhos que fiz em 2020. As cenas são SVG e CSS, sem biblioteca de desenho. O piano toca de verdade.
- **Página inicial em cenas.** Uma rolagem leva a esteira até a próxima parada. Quem conduz é a rolagem normal da página, com roda, toque ou teclado.
- **Um segredo no rodapé.** Só é baixado por quem encontra.

|                                             Projetos                                             |                                    Piano tocável                                    |                                 Cidade a lápis                                  |
| :----------------------------------------------------------------------------------------------: | :---------------------------------------------------------------------------------: | :-----------------------------------------------------------------------------: |
| <img src="docs/imagens/projetos.webp" alt="Lista de projetos com uma ficha desenhada ao lado" /> | <img src="docs/imagens/piano.webp" alt="Piano a lápis, tocável, na página Sobre" /> | <img src="docs/imagens/cidade.webp" alt="Cidade a lápis com fila na rodovia" /> |

## Tecnologias

| Área       | Ferramentas                                              |
| ---------- | -------------------------------------------------------- |
| Interface  | React 19, TypeScript, React Router, Motion, CSS puro     |
| Conteúdo   | JSON validado com Zod, Sveltia CMS                       |
| Build      | Vite, pré-renderização própria, pdfkit para o currículo  |
| Qualidade  | Vitest, Testing Library, axe-core, oxlint, Prettier      |
| Publicação | GitHub Actions (checagens) e Cloudflare Workers (deploy) |

## Como rodar

Precisa do Node 22.22 ou superior.

```bash
git clone https://github.com/EduardoKipper/portfolio.git
cd portfolio
npm install
npm run dev
```

O endereço local aparece no terminal.

| Comando           | O que faz                                                        |
| ----------------- | ---------------------------------------------------------------- |
| `npm run dev`     | Sobe o servidor de desenvolvimento                               |
| `npm run build`   | Gera a versão de produção em `dist/`, com as páginas e os PDFs   |
| `npm run preview` | Serve a versão gerada                                            |
| `npm test`        | Roda os testes                                                   |
| `npm run check`   | Roda lint, formatação, tipos e testes, como a checagem do GitHub |
| `npm run format`  | Formata o código                                                 |

## Estrutura

```
src/
  pages/       Uma página por rota
  sections/    Seções das páginas; story/ guarda a história interativa
  components/  Peças reutilizáveis
  content/     Textos do site, em pt/ e en/, e o formato deles (schema.ts)
  resume/      Currículo em PDF
  styles/      Cores, letras, peças a lápis e estilos globais
  fonts/       As três letras desenhadas
public/        Imagens e painel de edição
scripts/       Pré-renderização das páginas e gerador das peças a lápis
docs/          Documentação
```

Para mudar um texto, edite `src/content/` ou use o painel. Nenhum texto do site fica dentro dos componentes.

## Documentação

- [Arquitetura](docs/arquitetura.md): pastas, rotas, pré-renderização e publicação.
- [Conteúdo e idiomas](docs/conteudo-e-idiomas.md): como os textos são organizados.
- [Identidade visual](docs/identidade-visual.md): o traço, as cores, as letras e os desenhos.
- [Currículo em PDF](docs/curriculo.md): como ele é gerado.
- [Painel de edição](docs/painel-admin.md): como editar pelo navegador.
- [Decisões](docs/decisoes.md): o que foi escolhido e por quê.

## Contato

[LinkedIn](https://www.linkedin.com/in/eduardo-kipper) · [edukipper.dev/contato](https://edukipper.dev/contato/)
