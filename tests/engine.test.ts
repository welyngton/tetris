import { describe, expect, it, vi } from 'vitest';
import { Bag } from '../src/core/Bag';
import { HIDDEN_ROWS, ROWS } from '../src/core/Board';
import { cellsOf, PIECE_TYPES, type Rotation } from '../src/core/pieces';
import { clearPoints, gravityInterval, levelFor } from '../src/core/scoring';
import { CLEAR_DELAY, LOCK_DELAY, TetrisEngine, type ClearEvent } from '../src/core/TetrisEngine';
import { engineWith, fillBottom, seeded } from './helpers';

describe('sorteio das peças', () => {
  it('entrega as sete peças antes de repetir', () => {
    const bag = new Bag(seeded(7));
    for (let round = 0; round < 5; round++) {
      const drawn = Array.from({ length: 7 }, () => bag.next());
      expect(new Set(drawn).size).toBe(7);
    }
  });

  it('mostra na prévia exatamente o que vai sair', () => {
    const bag = new Bag(seeded(3));
    const preview = bag.peek(5);
    expect(Array.from({ length: 5 }, () => bag.next())).toEqual(preview);
  });
});

describe('peças', () => {
  it('têm quatro células em todas as rotações', () => {
    for (const type of PIECE_TYPES) {
      for (const rotation of [0, 1, 2, 3] as Rotation[]) {
        expect(cellsOf(type, rotation)).toHaveLength(4);
      }
    }
  });
});

describe('movimento', () => {
  it('para na parede', () => {
    const engine = engineWith('O');
    for (let i = 0; i < 20; i++) engine.move(-1);
    expect(engine.active!.x).toBe(0);
    expect(engine.move(-1)).toBe(false);
  });

  it('desce uma linha a cada intervalo de gravidade', () => {
    const engine = engineWith('T');
    const y = engine.active!.y;
    engine.update(gravityInterval(1) - 1);
    expect(engine.active!.y).toBe(y);
    engine.update(1);
    expect(engine.active!.y).toBe(y + 1);
  });

  it('usa wall kick para girar encostada na parede', () => {
    const engine = engineWith('I');
    engine.rotate(1);
    while (engine.move(-1));
    expect(engine.rotate(1)).toBe(true);
    const { type, rotation, x } = engine.active!;
    expect(Math.min(...cellsOf(type, rotation).map((c) => c.x + x))).toBeGreaterThanOrEqual(0);
  });

  it('fixa só depois do tempo de espera, e mover renova esse tempo', () => {
    const engine = engineWith('O');
    while (engine.softDropStep());
    engine.update(LOCK_DELAY - 1);
    engine.move(1);
    engine.update(LOCK_DELAY - 1);
    expect(engine.board.get(5, ROWS - 1)).toBeNull();
    engine.update(1);
    expect(engine.board.get(5, ROWS - 1)).toBe('O');
  });

  it('não deixa adiar a fixação para sempre', () => {
    const engine = engineWith('O');
    const locked = vi.fn();
    engine.events.on('lock', locked);
    while (engine.softDropStep());
    for (let i = 0; i < 40 && locked.mock.calls.length === 0; i++) {
      engine.update(LOCK_DELAY / 2);
      engine.move(i % 2 ? 1 : -1);
    }
    expect(locked).toHaveBeenCalled();
  });
});

describe('guardar peça', () => {
  it('troca uma vez por peça', () => {
    const engine = engineWith('T');
    const [second] = engine.next;
    expect(engine.hold()).toBe(true);
    expect(engine.held).toBe('T');
    expect(engine.active!.type).toBe(second);
    expect(engine.hold()).toBe(false);
    engine.hardDrop();
    expect(engine.hold()).toBe(true);
    expect(engine.active!.type).toBe('T');
  });
});

describe('limpeza de linhas', () => {
  it('limpa quatro linhas com a peça I e soma 800 pontos', () => {
    const engine = engineWith('I');
    fillBottom(engine, ['###.######', '###.######', '###.######', '###.######']);
    engine.board.set(0, ROWS - 5, 'Z');
    engine.rotate(1);
    while (engine.active!.x + cellsOf('I', 1)[0]!.x > 3) engine.move(-1);
    const before = engine.score;
    const distance = engine.ghostY - engine.active!.y;
    engine.hardDrop();

    expect(engine.phase).toBe('clearing');
    expect(engine.score - before).toBe(distance * 2 + 800);
    engine.update(CLEAR_DELAY);
    expect(engine.phase).toBe('falling');
    expect(engine.lines).toBe(4);
    // O que estava acima desceu quatro linhas.
    expect(engine.board.get(0, ROWS - 1)).toBe('Z');
  });

  it('reconhece um T-spin duplo', () => {
    const engine = engineWith('T');
    fillBottom(engine, ['###.......', '##...#####', '###.######']);
    const clears: ClearEvent[] = [];
    engine.events.on('clear', (event) => clears.push(event));
    engine.rotate(1);
    engine.move(-1);
    while (engine.softDropStep());
    expect(engine.rotate(1)).toBe(true);
    engine.hardDrop();
    expect(clears[0]).toMatchObject({ tSpin: true, points: 1200 });
    expect(clears[0]!.rows).toHaveLength(2);
  });

  it('sobe de nível a cada dez linhas', () => {
    expect(levelFor(1, 9)).toBe(1);
    expect(levelFor(1, 10)).toBe(2);
    expect(levelFor(5, 23)).toBe(7);
  });
});

describe('pontuação', () => {
  const base = { tSpin: false, level: 1, combo: 0, backToBack: false };

  it('multiplica pelo nível e soma combo e back-to-back', () => {
    expect(clearPoints({ ...base, lines: 1 })).toBe(100);
    expect(clearPoints({ ...base, lines: 2, level: 3 })).toBe(900);
    expect(clearPoints({ ...base, lines: 4, backToBack: true })).toBe(1200);
    expect(clearPoints({ ...base, lines: 1, combo: 2 })).toBe(200);
  });

  it('acelera a cada nível', () => {
    for (let level = 2; level <= 20; level++) {
      expect(gravityInterval(level)).toBeLessThan(gravityInterval(level - 1));
    }
  });
});

describe('fim de jogo', () => {
  it('termina quando a pilha chega ao topo', () => {
    const engine = new TetrisEngine({ random: seeded(1) });
    const over = vi.fn();
    engine.events.on('gameOver', over);
    for (let i = 0; i < 60 && engine.phase !== 'over'; i++) engine.hardDrop();
    expect(over).toHaveBeenCalledOnce();
    expect(engine.move(1)).toBe(false);
  });

  it('nunca deixa peça fora do tabuleiro em partidas aleatórias', () => {
    const random = seeded(99);
    for (let game = 0; game < 20; game++) {
      const engine = new TetrisEngine({ startLevel: 1 + (game % 10), random });
      for (let i = 0; i < 3000 && engine.phase !== 'over'; i++) {
        const roll = random();
        if (roll < 0.3) engine.move(-1);
        else if (roll < 0.6) engine.move(1);
        else if (roll < 0.75) engine.rotate(1);
        else if (roll < 0.85) engine.rotate(-1);
        else if (roll < 0.9) engine.hold();
        else if (roll < 0.95) engine.hardDrop();
        engine.update(random() * 200);
        if (!engine.active) continue;
        const { type, rotation, x, y } = engine.active;
        if (engine.phase === 'falling') {
          expect(engine.board.fits(cellsOf(type, rotation), x, y)).toBe(true);
        }
      }
      expect(engine.board.fullRows().length === 0 || engine.phase === 'clearing').toBe(true);
    }
    expect(HIDDEN_ROWS).toBeGreaterThan(2);
  });
});
