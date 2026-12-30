# Estilo E.K.

Regras de desenho tiradas de três desenhos a lápis do Eduardo, de 2020: um grifo, uma raposa e uma coruja. Servem para desenhar coisas novas com o mesmo traço.

- `regras.json`: os números que o desenho usa, com o valor medido em cada original e o quanto dá para confiar nele.
- `medidas.json`: a medição completa.
- `vetores/`: os três desenhos em linhas, extraídos das fotos.
- `letras.py`: desenha as três letras do site (`src/fonts/`) a partir da Mona Sans, com as medidas de `regras.json`.
- `retrato.py`: prepara o retrato a grafite da capa; o corte reto do moletom vira riscos soltos e o branco em volta da figura sai.
- `papel.py`: gera o ladrilho de papel dos recortes (`src/styles/pencil/paper.webp`).

## O que os três têm em comum

1. **Curva é feita de retas.** O contorno muda de direção em quinas de 16° a 40°, sem arco liso. Vale até para o corpo redondo da coruja.
2. **A linha respira, mas não afina.** A largura varia cerca de 28% ao longo do traço e a ponta termina cheia, um pouco mais grossa que o meio. Traço que some na ponta não é dele.
3. **Contorno cinza, ênfase escura.** O contorno tem 60% de pressão. As linhas importantes são 1,5 vez mais grossas e chegam a 82%. Nada é preto puro.
4. **Uma em cada três ou quatro pontas fica solta.** As linhas não fecham todas as formas; o olho completa.
5. **Sombra é grafite esfregado com hachura junta por cima.** Riscos paralelos a 1,7 vez a largura do contorno. Cada plano tem uma direção só.
6. **Pouquíssimo preto cheio, sempre na ponta.** De 0,3% a 3% da figura: olho, patas, cauda, garras.
7. **Bicho claro.** Nas figuras de linha, 70% ou mais é papel ou cinza claro. O grifo é a exceção: a massa escura fica no meio do corpo, e a cabeça e o peito ficam claros.

As regras 1 a 4 e a 6 saem das medidas. Na 5, o espaçamento foi medido só no grifo; o grafite esfregado e a direção única por plano são observação.

## Limites da medição

São prints de celular, com 390 a 890 px de diagonal. A raposa e a coruja são as menores, então a largura das linhas delas está um pouco exagerada. Uma foto melhor permite refinar os números.

## Uso dos originais

No portfólio, os desenhos originais podem aparecer. Em páginas de exemplo do estilo, só desenhos novos.
