/** Preferências e recorde, guardados no navegador do jogador. */
export interface SaveData {
  best: number;
  startLevel: number;
  music: boolean;
  sound: boolean;
}

const KEY = 'tetris:v1';
const DEFAULTS: SaveData = { best: 0, startLevel: 1, music: true, sound: true };

function load(): SaveData {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return { ...DEFAULTS, ...(stored as Partial<SaveData>) };
  } catch {
    // Armazenamento bloqueado (aba anônima) ou corrompido: joga com o padrão.
    return { ...DEFAULTS };
  }
}

const data = load();

export const save = {
  get: (): Readonly<SaveData> => data,

  update(changes: Partial<SaveData>): void {
    Object.assign(data, changes);
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch {
      // Sem armazenamento, vale só para esta sessão.
    }
  },
};
