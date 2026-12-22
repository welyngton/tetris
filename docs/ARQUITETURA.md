# Arquitetura

A regra principal: **as regras do jogo não conhecem o Phaser**. O motor em `core/` recebe comandos e tempo, e avisa o que aconteceu por eventos. O resto do código desenha, toca sons e lê os controles.

```
teclado ─┐
botões  ─┼─► PlayerInput ─► TetrisEngine ─► eventos ─► som, partículas, cenário
gestos  ─┘                       │
                                 └─► estado ─► BoardView e Hud (a cada quadro)
```

## Pastas

| Pasta | Responsabilidade | Usa Phaser? |
| --- | --- | --- |
| `src/core` | Tabuleiro, peças, rotação, pontuação e o motor `TetrisEngine` | Não |
| `src/input` | Teclas, repetição lateral e reconhecimento de gestos | Não |
| `src/layout` | Resolução e posição de cada parte da tela | Não |
| `src/audio` | Efeitos e música sintetizados com Web Audio | Não |
| `src/services` | Recorde e preferências; tamanho da janela | Só tipos |
| `src/art` | Paletas, fonte, blocos, painéis e paisagens desenhados em código | Sim |
| `src/view` | Componentes visuais: tabuleiro, placar, botões, efeitos, janelas | Sim |
| `src/scenes` | Cenas do Phaser, que ligam tudo | Sim |

## Decisões

### Pixels sempre inteiros

O jogo é desenhado numa tela pequena e ampliado por um número inteiro de pixels físicos (`layout/viewport.ts`). Todo pixel de arte fica do mesmo tamanho, em qualquer densidade de tela. O tamanho do bloco, por sua vez, é calculado para o tabuleiro ocupar o espaço disponível, e a textura é desenhada nesse tamanho em vez de ser esticada.

### Dois layouts

`layout/layout.ts` testa duas montagens e escolhe a que dá o maior tabuleiro:

- `stack`: informações numa faixa em cima. Costuma vencer no celular em pé.
- `side`: painéis dos dois lados. Costuma vencer no PC, no tablet e no celular deitado.

`tests/layout.test.ts` confere as duas em 15 telas reais: nada sai da área segura, nada se sobrepõe e os botões têm pelo menos 44 px.

### Girar a tela não perde a partida

O estado vive só no motor. Quando a janela muda de tamanho, a `GameScene` descarta os componentes visuais e monta outros com a mesma partida.

### Sem arquivos de imagem ou som

A arte e o áudio são gerados em código, então mudar uma cor em `art/palette.ts` muda o jogo todo. A exceção são os ícones de `public/`, gerados por `npm run icons`.

## Onde mexer

| Para mudar | Edite |
| --- | --- |
| Cores das peças ou cenários | `src/art/palette.ts` |
| Pontuação e velocidade | `src/core/scoring.ts` |
| Teclas | `src/input/actions.ts` |
| Sensibilidade dos gestos | `src/input/GestureTracker.ts` |
| Repetição ao segurar para o lado | `src/input/AutoRepeat.ts` |
| Música | `src/audio/songs.ts` |
| Efeitos sonoros | `SOUNDS` em `src/audio/AudioEngine.ts` |

Durante `npm run dev`, a variável `game` fica disponível no console do navegador.
