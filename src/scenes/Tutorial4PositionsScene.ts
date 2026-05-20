import Phaser from 'phaser';
import { Grid } from '../components/Grid';
import { BaseTutorialScene } from '../tutorial/BaseTutorialScene';
import { buildRichContainer, ghostGridOutline, keyGlyph } from '../tutorial/tutorialUtils';
import { col, palette, text } from '../theme';

const ROWS = 5;
const COLS = 6;
const BOTTOM_ROW = ROWS - 1;

export class Tutorial4PositionsScene extends BaseTutorialScene {
  constructor() { super('tutorial-4'); }

  create(): void {
    const { width, height } = this.sys.game.config as { width: number; height: number };

    const bg = this.add.graphics();
    bg.fillStyle(col.navyDeep, 1);
    bg.fillRect(0, 0, width, height);

    this.addSkipButton();
    this.addNextButton('Next →', 'tutorial-5');
    this.createKeyboard();

    this.add.text(width / 2, 36, 'Valid Craft Positions', {
      ...text.heading, fontSize: '22px',
    }).setOrigin(0.5, 0);

    const cellSize = height / 12;
    const gapBetween = 10;
    const availH = height - 80 - 50;
    const gridH_wanted = (availH - 2 * gapBetween) / 3;
    const visualCell = gridH_wanted / ROWS;
    const gridScale = visualCell / cellSize;

    const gridVisualW = COLS * cellSize * gridScale;
    const leftW = width * 0.52;
    const gridX = (leftW - gridVisualW) / 2;
    const slotH = ROWS * cellSize * gridScale + gapBetween;
    const startY = 80;

    const unitPatterns = this.cache.json.get('unitPatterns');

    const cellPx = cellSize * gridScale;

    const positions = [0, 2, 4];
    positions.forEach((startCol, i) => {
      const gridY = startY + i * slotH;

      const grid = new Grid(this, gridX, gridY, ROWS, COLS, cellSize);
      grid.setScale(gridScale);
      grid.patternMatcher.setPatterns(unitPatterns);
      ghostGridOutline(this, grid);
      grid.clearGrid();
      grid.setTile(BOTTOM_ROW, startCol, 'steel');
      grid.setTile(BOTTOM_ROW, startCol + 1, 'wood');
      grid.clearUnitOverlays();
      grid.hideCursor();

      const rowGfx = this.add.graphics();
      rowGfx.fillStyle(col.gold, 0.08);
      rowGfx.fillRect(gridX, gridY + BOTTOM_ROW * cellPx, COLS * cellPx, cellPx);
      rowGfx.lineStyle(1, col.gold, 0.35);
      rowGfx.strokeRect(gridX, gridY + BOTTOM_ROW * cellPx, COLS * cellPx, cellPx);

      if (i === 0) {
        const dotY = gridY - 7;
        for (let c = 0; c < COLS; c++) {
          const valid = c === 0 || c === 2 || c === 4;
          const dotX = gridX + c * cellPx + cellPx / 2;
          const dotGfx = this.add.graphics();
          if (valid) {
            dotGfx.fillStyle(col.gold, 0.9);
            dotGfx.fillCircle(dotX, dotY, 3.5);
          } else {
            dotGfx.fillStyle(col.steelLight, 0.2);
            dotGfx.fillCircle(dotX, dotY, 2);
          }
        }
      }
    });

    const textX = leftW + 16;
    const textW = width - textX - 16;

    this.add.text(textX, height * 0.38, 'Rule', {
      ...text.subheading,
    }).setOrigin(0, 0.5);

    buildRichContainer(this, textX, height * 0.38 + 32, [
      { text: 'The pattern always sits in the' },
      { newline: true },
      { text: 'bottom of the grid', color: palette.gold, bold: true },
      { text: '.' },
      { newline: true },
      { newline: true },
      { text: 'It can start at the' },
      { newline: true },
      { text: '1st, 3rd or 5th', color: palette.gold, bold: true },
      { text: ' column.' },
    ], textW);

    const keyY = height * 0.72;
    keyGlyph(this, textX + 14, keyY, 'R');
    this.add.text(textX + 28, keyY - 8, 'next page', { fontSize: '11px', color: palette.muted }).setOrigin(0, 0);
  }

  update(): void {
    const actions = this.controller.getActions();
    if (actions.sendTroops) this.scene.start('tutorial-5');
  }
}
