import Phaser from 'phaser';
import { col, palette, text } from '../theme';
import type { Grid } from '../components/Grid';

export const UNIT_SLOTS = [
  { unit: 'soldier' as const, startCol: 0, patternRows: 1, tiles: ['steel', 'wood'] as [string, string] },
  { unit: 'archer'  as const, startCol: 2, patternRows: 1, tiles: ['fire',  'wood'] as [string, string] },
  { unit: 'lancer'  as const, startCol: 4, patternRows: 2, tiles: ['fire', 'steel'] as [string, string] },
] as const;

const GOOD_JOB_LABELS = ['Nice!', 'Good job!', 'Perfect!'];

export function showGoodJobSplash(scene: Phaser.Scene, onComplete?: () => void): void {
  const { width, height } = scene.sys.game.config as { width: number; height: number };
  const label = GOOD_JOB_LABELS[Math.floor(Math.random() * GOOD_JOB_LABELS.length)];
  const t = scene.add.text(width / 2, height / 2, label, {
    fontSize: '32px', color: '#ffffff', fontStyle: 'bold',
  }).setOrigin(0.5).setAlpha(0);
  scene.tweens.add({ targets: t, alpha: 1, duration: 200 });
  scene.time.delayedCall(900, () =>
    scene.tweens.add({ targets: t, alpha: 0, duration: 200, onComplete: () => { t.destroy(); onComplete?.(); } })
  );
}

interface PatternData { unit: string; pattern: string[][]; }

export type RichPart =
  | { text: string; color?: string; bold?: boolean }
  | { key: string }
  | { tile: string }
  | { newline: true };

/**
 * Lays out rich text with inline key-cap glyphs and tile images.
 * Wraps at maxWidth or on explicit { newline } parts.
 */
export function buildRichContainer(
  scene: Phaser.Scene,
  x: number,
  y: number,
  parts: RichPart[],
  maxWidth: number,
  hidden = false,
): Phaser.GameObjects.Container {
  const container = scene.add.container(x, y);
  const fontSize = 14;
  const lineH = fontSize + 10;
  const tileSize = 18;
  let curX = 0;
  let curY = 0;

  const newLine = () => { curX = 0; curY += lineH; };

  for (const part of parts) {
    if ('newline' in part) {
      newLine();
      continue;
    }

    if ('key' in part) {
      const g = keyGlyph(scene, 0, 0, part.key);
      const gW = g.getBounds().width;
      if (curX + gW > maxWidth && curX > 0) newLine();
      g.setPosition(curX + gW / 2, curY + lineH / 2);
      container.add(g);
      curX += gW + 6;
      continue;
    }

    if ('tile' in part) {
      if (curX + tileSize > maxWidth && curX > 0) newLine();
      const img = scene.add.image(curX, curY + lineH / 2, 'elements', part.tile)
        .setDisplaySize(tileSize, tileSize).setOrigin(0, 0.5);
      container.add(img);
      curX += tileSize + 6;
      continue;
    }

    // text part — word-wrap manually
    const color = part.color ?? palette.offWhite;
    const style = part.bold
      ? { fontSize: `${fontSize}px`, color, fontStyle: 'bold' as const }
      : { fontSize: `${fontSize}px`, color };
    const words = part.text.split(' ');
    for (let wi = 0; wi < words.length; wi++) {
      const word = wi < words.length - 1 ? words[wi] + ' ' : words[wi];
      const t = scene.add.text(0, 0, word, { ...text.small, ...style }).setOrigin(0, 0);
      if (curX + t.width > maxWidth && curX > 0) newLine();
      t.setPosition(curX, curY + (lineH - t.height) / 2);
      container.add(t);
      curX += t.width;
    }
  }

  container.setVisible(!hidden);
  return container;
}

export function highlightCells(
  scene: Phaser.Scene,
  grid: Grid,
  cells: { row: number; col: number }[],
): Phaser.GameObjects.Graphics {
  const gfx = scene.add.graphics();
  const cellPx = grid.cellSize * grid.scaleX;
  cells.forEach(({ row, col: c }) => {
    const x = grid.x + c * cellPx;
    const y = grid.y + row * cellPx;
    gfx.lineStyle(3, col.playerGreen, 1);
    gfx.strokeRect(x, y, cellPx, cellPx);
  });
  scene.tweens.add({ targets: gfx, alpha: 0.3, yoyo: true, repeat: -1, duration: 600 });
  return gfx;
}

export function highlightRect(
  scene: Phaser.Scene,
  x: number, y: number, w: number, h: number,
  delay = 0,
): Phaser.GameObjects.Graphics {
  const gfx = scene.add.graphics();
  gfx.lineStyle(2, col.playerGreen, 0.85);
  gfx.strokeRect(x - 2, y - 2, w + 4, h + 4);
  scene.tweens.add({ targets: gfx, alpha: 0.3, yoyo: true, repeat: -1, duration: 600, delay });
  return gfx;
}

/** Draws a full cell-by-cell outline for a cleared (ghost) grid so all cells are visible. */
export function ghostGridOutline(scene: Phaser.Scene, grid: Grid): Phaser.GameObjects.Graphics {
  const gfx = scene.add.graphics();
  const cellPx = grid.cellSize * grid.scaleX;
  for (let row = 0; row < grid.rows; row++) {
    for (let c = 0; c < grid.cols; c++) {
      const x = grid.x + c * cellPx;
      const y = grid.y + row * cellPx;
      gfx.lineStyle(1, col.steelLight, 0.35);
      gfx.strokeRect(x, y, cellPx, cellPx);
    }
  }
  return gfx;
}

/** Renders a styled key cap badge (e.g. "↑", "SPACE", "R") as a container. */
export function keyGlyph(
  scene: Phaser.Scene,
  x: number,
  y: number,
  label: string,
): Phaser.GameObjects.Container {
  const isLong = label.length > 2;
  const padX = isLong ? 10 : 7;
  const padY = 4;
  const fontSize = isLong ? '11px' : '13px';

  const t = scene.add.text(0, 0, label, {
    fontSize,
    fontStyle: 'bold',
    color: palette.gold,
  }).setOrigin(0.5, 0.5);

  const w = t.width + padX * 2;
  const h = t.height + padY * 2;

  const bg = scene.add.graphics();
  bg.fillStyle(col.navyLight, 1);
  bg.fillRoundedRect(-w / 2, -h / 2, w, h, 4);
  bg.lineStyle(1.5, col.steel, 0.9);
  bg.strokeRoundedRect(-w / 2, -h / 2, w, h, 4);

  const container = scene.add.container(x, y, [bg, t]);
  return container;
}

export function drawPatternDiagram(
  scene: Phaser.Scene,
  x: number, y: number,
  pattern: string[][],
  tileSize: number,
): Phaser.GameObjects.Container {
  const container = scene.add.container(x, y);
  const reversed = [...pattern].reverse();
  for (let row = 0; row < reversed.length; row++) {
    for (let c = 0; c < reversed[row].length; c++) {
      const tx = c * (tileSize + 2);
      const ty = row * (tileSize + 2);
      container.add(scene.add.image(tx, ty, 'elements', reversed[row][c])
        .setOrigin(0, 0).setDisplaySize(tileSize, tileSize));
    }
  }
  return container;
}

export function patternHint(
  scene: Phaser.Scene,
  x: number, y: number,
  unitKey: string,
  patterns: PatternData[],
): Phaser.GameObjects.Container {
  const pd = patterns.find(p => p.unit === unitKey)!;
  const container = scene.add.container(x, y);
  const tileSize = 20;
  const label = scene.add.text(0, 0, unitKey.charAt(0).toUpperCase() + unitKey.slice(1), {
    ...text.label,
    fontSize: '12px',
  }).setOrigin(0, 0);
  container.add(label);
  const diagram = drawPatternDiagram(scene, 0, 16, pd.pattern, tileSize);
  container.add(diagram);
  return container;
}
