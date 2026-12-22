import { describe, expect, it, vi } from 'vitest';
import { AutoRepeat, REPEAT_DELAY, REPEAT_INTERVAL } from '../src/input/AutoRepeat';
import { GestureTracker } from '../src/input/GestureTracker';

describe('repetição lateral', () => {
  it('move ao pressionar, espera e então repete', () => {
    const move = vi.fn();
    const repeat = new AutoRepeat(move);
    repeat.press(-1);
    expect(move).toHaveBeenCalledTimes(1);
    repeat.update(REPEAT_DELAY - 1);
    expect(move).toHaveBeenCalledTimes(1);
    repeat.update(1 + REPEAT_INTERVAL);
    expect(move).toHaveBeenCalledTimes(3);
  });

  it('volta ao lado ainda pressionado quando o último é solto', () => {
    const move = vi.fn();
    const repeat = new AutoRepeat(move);
    repeat.press(-1);
    repeat.press(1);
    repeat.release(1);
    repeat.update(REPEAT_DELAY);
    expect(move).toHaveBeenLastCalledWith(-1);
    repeat.release(-1);
    move.mockClear();
    repeat.update(1000);
    expect(move).not.toHaveBeenCalled();
  });
});

describe('gestos', () => {
  const setup = () => {
    const handlers = {
      move: vi.fn(),
      softDrop: vi.fn(),
      hardDrop: vi.fn(),
      rotate: vi.fn(),
      hold: vi.fn(),
    };
    return { handlers, gesture: new GestureTracker(10, handlers) };
  };

  it('toque gira', () => {
    const { handlers, gesture } = setup();
    gesture.down(50, 50, 0);
    gesture.up(52, 51, 90);
    expect(handlers.rotate).toHaveBeenCalledOnce();
  });

  it('arrasto lateral move uma coluna por célula e não gira ao soltar', () => {
    const { handlers, gesture } = setup();
    gesture.down(50, 50, 0);
    gesture.drag(82, 53, 100);
    gesture.up(82, 53, 120);
    expect(handlers.move.mock.calls).toEqual([[1], [1], [1]]);
    expect(handlers.rotate).not.toHaveBeenCalled();
  });

  it('deslizar rápido para baixo derruba, para cima guarda', () => {
    const { handlers, gesture } = setup();
    gesture.down(50, 50, 0);
    gesture.drag(51, 90, 80);
    gesture.up(51, 95, 100);
    expect(handlers.hardDrop).toHaveBeenCalledOnce();
    expect(handlers.softDrop).not.toHaveBeenCalled();
    gesture.down(50, 90, 200);
    gesture.up(50, 40, 300);
    expect(handlers.hold).toHaveBeenCalledOnce();
  });

  it('arrastar devagar para baixo desce linha a linha', () => {
    const { handlers, gesture } = setup();
    gesture.down(50, 50, 0);
    gesture.drag(50, 81, 400);
    gesture.up(50, 81, 500);
    expect(handlers.softDrop).toHaveBeenCalledTimes(3);
    expect(handlers.hardDrop).not.toHaveBeenCalled();
  });
});
