# Tetris

Tetris em pixel art para celular, tablet e computador, feito com [Phaser 4](https://phaser.io) e TypeScript.

**Jogue em: https://welyngton.github.io/tetris/**

![Partida no computador](docs/partida-pc.png)

<img src="docs/partida-celular.png" alt="Partida no celular" width="280" />

## Como jogar

Complete linhas horizontais para limpá-las. A cada dez linhas o nível sobe, as peças caem mais rápido e, a cada dois níveis, o cenário muda.

| Ação | Teclado | Toque no tabuleiro | Botão na tela |
| --- | --- | --- | --- |
| Mover | ← → ou A D | Arrastar para o lado | ← → |
| Girar | ↑, W ou X (Z gira ao contrário) | Tocar | ↻ |
| Descer rápido | ↓ ou S | Arrastar para baixo | ↓ |
| Derrubar | Espaço | Deslizar rápido para baixo | ⤓ |
| Guardar peça | C ou Shift | Deslizar para cima | Peça na bandeja |
| Pausar | P ou Esc | | ❚❚ |

No celular, use "Adicionar à tela de início" para jogar em tela cheia.

### Regras

- Sorteio "7-bag": as sete peças saem embaralhadas antes de qualquer repetição.
- Rotação pelo Super Rotation System, com os empurrões de parede oficiais.
- Uma peça apoiada leva meio segundo para fixar. Mover ou girar renova esse tempo até 15 vezes.
- Pontos por limpeza, multiplicados pelo nível: 100, 300, 500 e 800 para uma a quatro linhas. T-spins valem de 400 a 1600.
- Quatro linhas ou T-spins em sequência valem 50% a mais. Limpezas seguidas somam um combo de 50 pontos por passo.

## Desenvolvimento

Precisa do Node.js 22 ou mais novo.

```sh
npm install
npm run dev        # servidor local com recarga automática
npm test           # testes das regras, dos controles e do layout
npm run build      # checa os tipos e gera dist/
npm run preview    # serve o dist/ gerado
```

A organização do código está em [docs/ARQUITETURA.md](docs/ARQUITETURA.md).

## Publicação

O workflow [`deploy.yml`](.github/workflows/deploy.yml) testa e compila cada pull request. Quando algo entra na `main`, ele também publica no GitHub Pages. O repositório precisa estar com **Settings → Pages → Source** em **GitHub Actions**.

## Licença

Código sob a [licença MIT](LICENSE). Projeto de fã, sem vínculo com a The Tetris Company. Tetris é marca registrada de seus donos.
