import Phaser from 'phaser';
import { col, palette, text } from '../theme';
import type { Grid } from '../components/Grid';

interface PatternData { unit: string; pattern: string[][]; }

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
    gfx.lineStyle(3, col.gold, 1);
    gfx.strokeRect(x, y, cellPx, cellPx);
  });
  scene.tweens.add({ targets: gfx, alpha: 0.3, yoyo: true, repeat: -1, duration: 600 });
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

/** Renders an inline row of text + key glyph(s) as a Container. Returns {container, height}. */
export function instrLine(
  scene: Phaser.Scene,
  x: number,
  y: number,
  parts: Array<{ text?: string; key?: string }>,
  maxWidth: number,
): Phaser.GameObjects.Container {
  const container = scene.add.container(x, y);
  let curX = 0;
  const lineH = 22;

  parts.forEach(part => {
    if (part.key) {
      const g = keyGlyph(scene, 0, 0, part.key);
      const w = (g.getBounds().width);
      g.setPosition(curX + w / 2, lineH / 2);
      container.add(g);
      curX += w + 6;
    } else if (part.text) {
      const t = scene.add.text(curX, 0, part.text, { ...text.small, fontSize: '13px' }).setOrigin(0, 0);
      container.add(t);
      curX += t.width + 4;
    }
  });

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
