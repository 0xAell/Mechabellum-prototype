import { GAME_CONFIG } from '../../core/config/gameConfig';
import { moments, type Frame, type RoundFilm } from '../../core/game/roundFilm';
import { getUnitCenter, getUnitBlueprint } from '../../core/game/unitCatalog';

function drawMap(canvas: HTMLCanvasElement, frame: Frame, close: boolean) {
  const { gridCols: w, gridRows: h, enemyZoneRows: zone } = GAME_CONFIG;
  const g = canvas.getContext('2d');
  if (!g) return;
  canvas.width = w * 14;
  canvas.height = h * 14;
  g.scale(14, 14);
  if (close && frame.hits.length) {
    const cells = [...frame.units, ...frame.hits].map(getUnitCenter);
    const xs = cells.map(cell => cell.x);
    const ys = cells.map(cell => cell.y);
    const x = Math.min(...xs), y = Math.min(...ys);
    const right = Math.max(...xs), bottom = Math.max(...ys);
    // Never crop a living unit out of a close-up. The field edges stop the camera.
    const zoom = Math.max(1, Math.min(3.6, w / (right - x + 7), h / (bottom - y + 7)));
    const left = Math.max(0, Math.min(w - w / zoom, (x + right - w / zoom) / 2));
    const top = Math.max(0, Math.min(h - h / zoom, (y + bottom - h / zoom) / 2));
    g.scale(zoom, zoom);
    g.translate(-left, -top);
  }
  g.fillStyle = '#0c131b';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#231b24';
  g.fillRect(0, 0, w, zone);
  g.fillStyle = '#0d2526';
  g.fillRect(0, h - zone, w, zone);
  g.lineWidth = 0.11;
  g.strokeStyle = '#a3b8cd24';
  g.beginPath();
  for (let i = 0; i < w; i += 3) { g.moveTo(i, 0); g.lineTo(i, h); }
  for (let i = 0; i < h; i += 3) { g.moveTo(0, i); g.lineTo(w, i); }
  g.stroke();
  for (const unit of frame.units) {
    const { x, y } = getUnitCenter(unit);
    g.beginPath();
    if (unit.team === 'PLAYER') {
      g.fillStyle = '#62f2ca';
      g.arc(x, y, 0.88, 0, Math.PI * 2);
    } else {
      g.fillStyle = '#ff878e';
      g.moveTo(x, y + 1.1);
      g.lineTo(x - 1, y - 0.85);
      g.lineTo(x + 1, y - 0.85);
      g.closePath();
    }
    g.strokeStyle = '#07121d';
    g.lineWidth = 0.2;
    g.fill();
    g.stroke();
  }
  for (const hit of frame.hits) {
    const { x, y } = getUnitCenter(hit);
    g.beginPath();
    g.strokeStyle = '#ffda80';
    g.lineWidth = 0.32;
    g.arc(x, y, 1.7, 0, Math.PI * 2);
    if (hit.hp === 0) {
      g.moveTo(x - 0.6, y - 0.6); g.lineTo(x + 0.6, y + 0.6);
      g.moveTo(x + 0.6, y - 0.6); g.lineTo(x - 0.6, y + 0.6);
    }
    g.stroke();
  }
}

// Keep controls outside the battle store. Reviewing a cue never dispatches an action.
export function drawRoundFilm(host: HTMLElement, film?: RoundFilm): void {
  const list = moments(film);
  host.replaceChildren();
  host.hidden = !list.length;
  if (!list.length) return;
  host.className = 'formation';
  const canvas = document.createElement('canvas');
  canvas.setAttribute('role', 'img');
  const info = document.createElement('div');
  const title = document.createElement('strong');
  title.textContent = 'Formation review';
  const choices = document.createElement('div');
  choices.className = 'formation__cues';
  const view = document.createElement('button');
  view.type = 'button';
  view.textContent = 'Auto zoom';
  view.className = 'formation__zoom';
  const report = document.createElement('div');
  report.setAttribute('aria-live', 'polite');
  const legend = document.createElement('small');
  legend.textContent = 'Rings mark lost troop HP this step. × marks a fall.';
  info.append(view, title, choices, report, legend);
  host.append(canvas, info);
  const buttons = list.map(({ label, frame }, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label + '  ' + (frame.ms / 1000).toFixed(2) + 's';
    button.addEventListener('click', () => select(index));
    choices.append(button);
    return button;
  });
  let autoZoom = true;
  let current = 0;
  view.addEventListener('click', () => {
    autoZoom = !autoZoom;
    select(current);
  });
  function select(index: number) {
    current = index;
    view.setAttribute('aria-pressed', String(autoZoom));
    const { frame, label } = list[index];
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    drawMap(canvas, frame, autoZoom);
    const worst = frame.hits.reduce<Frame['hits'][number] | undefined>(
      (best, hit) => !best || hit.lost > best.lost ? hit : best, undefined
    );
    legend.textContent = worst
      ? (worst.team === 'PLAYER' ? 'Your ' : 'Enemy ') + getUnitBlueprint(worst.type).name +
        ' lost ' + Number(worst.lost.toFixed(2)) + ' HP. Rings mark hits, × marks a fall.'
      : 'Troops on the field. Buildings are excluded.';
    report.replaceChildren();
    for (const team of ['PLAYER', 'ENEMY']) {
      const count = frame.units.filter(u => u.team === team).length;
      const lost = frame.hits.reduce((sum, u) => u.team === team ? sum + u.lost : sum, 0);
      const side = document.createElement('span');
      side.textContent = (team === 'PLAYER' ? '● You ' : '▼ Enemy ') + count + (lost ? '  −' + Number(lost.toFixed(2)) + ' HP' : '');
      report.append(side);
    }
    canvas.setAttribute('aria-label', label + '. ' + Array.from(report.children, el => el.textContent).join('. '));
  }
  select(Math.max(0, list.findIndex(item => item.frame === film?.peak)));
}
