# correnteza

Gerador de pôsteres no navegador: você escreve uma palavra e linhas de tinta correm em volta das letras.

**[Ver no ar](https://asafedev-br.github.io/correnteza/)**

![Pôster com a palavra MARÉ cercada por linhas rosa e azuis, ao lado dos controles](docs/captura.png)

## O que faz

- Quatro jogos de tintas, no espírito da impressão risográfica.
- Controles de espaçamento, agitação e semente.
- O endereço guarda o pôster: o mesmo link desenha a mesma composição.
- Exporta PNG de 1200 × 1600.
- Nada é enviado a servidor.

## Como rodar

```bash
npm install
npm start               # servidor local
npm run test:coverage   # testes com cobertura
```

## Decisões

| Decisão | Motivo |
|---|---|
| Canvas 2D, sem WebGL | O desenho é estático depois de pronto; 2D basta e exporta direto. |
| Aleatório com semente | Um link precisa reproduzir o pôster. |
| Grade de ocupação | Manter distância entre linhas sem comparar cada ponto com todos. |
| Letras em tinta sólida com respiro | A primeira versão, só com o vazio entre as linhas, era ilegível. |
| `multiply` no papel claro e `screen` no escuro | As tintas se comportam como tinta sobre tinta ou como luz. |
| Parâmetros do endereço sempre limitados | Um link malformado não pode travar a página. |

## Limites honestos

- O mesmo link pode variar um pouco entre navegadores, porque a máscara das letras depende de como cada um desenha a fonte.
- A fonte das letras vem do Google Fonts; sem ela o pôster usa a fonte do sistema.
- 1200 × 1600 serve para telas e impressão pequena, não para formatos grandes.
- Testado em navegador real apenas no Chrome para desktop. O download do PNG foi verificado até a geração do arquivo, sem salvá-lo em disco.

## Licença

MIT
