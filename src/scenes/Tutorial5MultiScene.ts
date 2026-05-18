import Phaser from 'phaser';
import { BaseTutorialScene } from '../tutorial/BaseTutorialScene';
import { keyGlyph } from '../tutorial/tutorialUtils';
import { col, palette, text } from '../theme';


export class Tutorial5MultiScene extends BaseTutorialScene {
  private allMatched = false;
  private deployed = false;
  private walkOffCount = 0;

  constructor() { super('tutorial-5'); }

  create(): void {
    this.createGrid((unit) => this.onUnitReleased(unit));
    this.breakAccidentalMatches();
    this.createKeyboard();
    this.addSkipButton();
    this.addNextButton('Next →', 'tutorial-6');

    const unitPatterns: { unit: string; pattern: string[][] }[] = this.cache.json.get('unitPatterns');
    const { panelX, panelW, gridY } = this.layout;
    const panelTop = gridY + 8;

    this.add.text(panelX, panelTop, 'Build all three:', {
      ...text.subheading, fontSize: '15px',
    }).setOrigin(0, 0);

    keyGlyph(this, panelX + 14, panelTop + 22, 'R');
    this.add.text(panelX + 28, panelTop + 14, 'release all', { fontSize: '11px', color: palette.muted }).setOrigin(0, 0);

    // Per-unit slots: startCol and pattern height in rows
    const { gridX, displayH, cellPx } = this.layout;
    const SLOTS = [
      { unit: 'soldier', startCol: 0, patternRows: 1 },
      { unit: 'archer',  startCol: 2, patternRows: 1 },
      { unit: 'lancer',  startCol: 4, patternRows: 2 },
    ];

    SLOTS.forEach(({ unit, startCol, patternRows }, i) => {
      const bx = gridX + startCol * cellPx;
      const by = gridY + (5 - patternRows) * cellPx;
      const bw = 2 * cellPx;
      const bh = patternRows * cellPx;

      const borderGfx = this.add.graphics();
      borderGfx.lineStyle(2, col.gold, 0.85);
      borderGfx.strokeRect(bx - 2, by - 2, bw + 4, bh + 4);
      this.tweens.add({ targets: borderGfx, alpha: 0.3, yoyo: true, repeat: -1, duration: 600, delay: i * 150 });

      // Unit name + pattern diagram below the grid, aligned under the slot
      const hintY = gridY + displayH + 6;
      const slotCenterX = bx + bw / 2;
      this.add.text(slotCenterX, hintY, unit.charAt(0).toUpperCase() + unit.slice(1), {
        fontSize: '10px', color: palette.gold, fontStyle: 'bold',
      }).setOrigin(0.5, 0);

      const pd = unitPatterns.find(p => p.unit === unit)!;
      const tileSize = 12;
      const diagramW = pd.pattern[0].length * (tileSize + 2) - 2;
      const diagramX = slotCenterX - diagramW / 2;
      const reversed = [...pd.pattern].reverse();
      reversed.forEach((row, r) => {
        row.forEach((mat, c) => {
          this.add.image(diagramX + c * (tileSize + 2), hintY + 14 + r * (tileSize + 2), 'elements', mat)
            .setOrigin(0, 0).setDisplaySize(tileSize, tileSize);
        });
      });
    });

    this.instrText = this.add.text(panelX + panelW / 2, gridY + 300, 'Build Soldier, Archer & Lancer,\nthen press R.', {
      ...text.small,
      align: 'center',
      wordWrap: { width: panelW - 16 },
    }).setOrigin(0.5, 0);

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      const coords = this.grid.getGridCoordinates(pointer.x, pointer.y);
      if (coords) this.grid.touchBlockXY(coords.row, coords.col);
    });
  }

  private breakAccidentalMatches(): void {
    const g = this.grid;
    const checkPairs: [number, number, string, string][] = [
      [4, 0, 'steel', 'wood'], [4, 2, 'fire', 'wood'], [4, 4, 'fire', 'steel'],
    ];
    checkPairs.forEach(([row, c, mat1, mat2]) => {
      if (g.grid[row][c].color === mat1) g.setTile(row, c, 'magic');
      if (g.grid[row - 1][c].color === mat2) g.setTile(row - 1, c, 'magic');
    });
  }

  private onUnitReleased(unit: string): void {
    if (!this.deployed) return;
    this.walkOffCount++;
    this.spawnUnitWalkOff(unit, () => {
      if (this.walkOffCount >= 3) {
        this.time.delayedCall(400, () => this.scene.start('tutorial-6'));
      }
    });
  }

  update(): void {
    if (this.deployed) return;
    const actions = this.controller.getActions();
    if (actions.moveCursor) this.grid.moveCursor(actions.moveCursor.dx, actions.moveCursor.dy);
    if (actions.confirmSwap) this.grid.swapBlocks();
    if (actions.sendTroops) {
      if (this.allMatched) {
        this.deployed = true;
        this.grid.resetGrid();
      }
      return;
    }

    const matches = this.grid.patternMatcher.matchPatterns();
    if (matches.length >= 3 && !this.allMatched) {
      this.allMatched = true;
      this.instrText?.setText('All three ready!\nPress R to send them.');
    } else if (matches.length < 3 && this.allMatched) {
      this.allMatched = false;
      this.instrText?.setText('Build Soldier, Archer & Lancer,\nthen press R.');
    }
  }
}
