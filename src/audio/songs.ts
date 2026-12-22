/** Música original em lá menor. Notas em números MIDI, em colcheias; 0 é pausa. */
type Pattern = readonly number[];

const LEAD: readonly Pattern[] = [
  [69, 0, 72, 76, 0, 74, 72, 0],
  [77, 0, 76, 72, 0, 69, 0, 72],
  [67, 0, 72, 76, 0, 79, 76, 0],
  [74, 0, 71, 67, 0, 71, 74, 0],
  [69, 0, 72, 76, 0, 81, 79, 0],
  [77, 0, 76, 72, 0, 77, 0, 76],
  [74, 0, 77, 81, 0, 79, 77, 74],
  [76, 0, 0, 71, 0, 68, 0, 0],
  [74, 77, 81, 0, 79, 77, 76, 0],
  [76, 0, 72, 69, 0, 72, 76, 0],
  [71, 0, 68, 71, 0, 76, 74, 71],
  [72, 0, 69, 0, 69, 0, 0, 0],
  [74, 77, 81, 0, 84, 81, 79, 0],
  [79, 0, 76, 72, 0, 76, 79, 0],
  [77, 0, 74, 71, 0, 68, 71, 74],
  [69, 0, 0, 76, 69, 0, 0, 0],
];

/** Fundamental e terça de cada compasso, para baixo e arpejo. */
const CHORDS: readonly (readonly [root: number, third: number])[] = [
  [45, 48], [41, 45], [48, 52], [43, 47], [45, 48], [41, 45], [50, 53], [40, 44],
  [50, 53], [45, 48], [40, 44], [45, 48], [50, 53], [48, 52], [40, 44], [45, 48],
];

export const STEPS_PER_BAR = 8;
export const SONG_STEPS = LEAD.length * STEPS_PER_BAR;

export interface Step {
  lead: number;
  bass: number;
  arpeggio: number;
  hat: boolean;
}

export function stepAt(index: number): Step {
  const bar = Math.floor(index / STEPS_PER_BAR) % LEAD.length;
  const beat = index % STEPS_PER_BAR;
  const [root, third] = CHORDS[bar]!;
  const arpeggio = [root, third, root + 7, third][beat % 4]! + 24;
  return {
    lead: LEAD[bar]![beat]!,
    bass: beat % 2 === 0 ? root + (beat % 4 === 2 ? 12 : 0) : 0,
    arpeggio: beat % 2 === 1 ? arpeggio : 0,
    hat: beat % 2 === 1,
  };
}
