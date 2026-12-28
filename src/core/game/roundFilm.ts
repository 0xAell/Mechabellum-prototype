import type { UnitState } from './types';

type Troop = Pick<UnitState, 'id' | 'team' | 'x' | 'y' | 'type' | 'hp'>;
export interface Frame {
  ms: number;
  units: Troop[];
  hits: Array<Troop & { lost: number }>;
  loss: number;
}
export interface RoundFilm {
  opening: Frame;
  first?: Frame;
  peak?: Frame;
  closing?: Frame;
}

function frame(units: readonly Troop[], ms: number, hits: Frame['hits'] = [], loss = 0): Frame {
  return { ms, hits, loss, units: units.map(({ id, team, type, x, y, hp }) => ({ id, team, type, x, y, hp })) };
}

export function openFilm(units: readonly Troop[]): RoundFilm {
  return { opening: frame(units, 0) };
}

// Timings are per simulation step, never per animation frame. Reinforcements enter
// "before" at spawn time, so their HP cannot cancel a neighbour's actual losses.
export function cutFrame(film: RoundFilm, before: readonly Troop[], after: readonly Troop[], ms: number): RoundFilm {
  const live = new Map(after.map(unit => [unit.id, unit]));
  const hits: Frame['hits'] = [];
  let loss = 0;
  for (const unit of before) {
    const survivor = live.get(unit.id);
    const hp = Math.max(0, survivor?.hp ?? 0);
    const lost = unit.hp - hp;
    if (lost <= 0) continue;
    const { id, team, type, x, y } = survivor ?? unit;
    hits.push({ id, team, type, x, y, hp, lost });
    loss += lost;
  }
  if (loss <= (film.peak?.loss ?? 0)) return film;
  const peak = frame(after, ms, hits, loss);
  return { ...film, first: film.first ?? peak, peak };
}

export function closeFilm(film: RoundFilm, units: readonly Troop[], ms: number): RoundFilm {
  return { ...film, closing: film.peak?.ms === ms ? film.peak : frame(units, ms) };
}

export function moments(film?: RoundFilm): Array<{ label: string; frame: Frame }> {
  if (!film?.closing || film.closing.ms === 0) return [];
  const result: Array<{ label: string; frame: Frame }> = [];
  function add(label: string, value?: Frame) {
    if (!value) return;
    const last = result.at(-1);
    if (last?.frame.ms === value.ms) last.label += ' · ' + label;
    else result.push({ label, frame: value });
  }
  add('Opening', film.opening);
  add('First loss', film.first);
  add('Peak loss', film.peak);
  add('Finish', film.closing);
  return result;
}
