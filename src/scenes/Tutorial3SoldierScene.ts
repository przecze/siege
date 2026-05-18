import Phaser from 'phaser';
import { BaseTutorialScene } from '../tutorial/BaseTutorialScene';
import { drawPatternDiagram, ghostGridOutline, keyGlyph } from '../tutorial/tutorialUtils';
import { palette, text } from '../theme';

export class Tutorial3SoldierScene extends BaseTutorialScene {
  private patternMatched = false;
  private deployed = false;

  constructor() { super('tutorial-3'); }

  create(): void {
    this.createGrid(() => this.onUnitReleased());
    this.breakAccidentalMatch();

    const savedCursor = this.registry.get('tutCursor') as { row: number; col: number } | undefined;
    if (savedCursor) this.grid.setCursor(savedCursor.row, savedCursor.col);

    const savedBlocks = this.registry.get('tutBlocks') as {
      blockA: { row: number; col: number; color: string };
      blockB: { row: number; col: number; color: string };
    } | undefined;
    if (savedBlocks) {
      this.grid.setTile(savedBlocks.blockA.row, savedBlocks.blockA.col, savedBlocks.blockA.color);
      this.grid.setTile(savedBlocks.blockB.row, savedBlocks.blockB.col, savedBlocks.blockB.color);
    }
    ghostGridOutline(this, this.grid);
    this.createKeyboard();
    this.addSkipButton();
    this.addNextButton('Next →', 'tutorial-4');

    const { panelX, panelW, gridX, gridY, displayH, cellPx } = this.layout;
    const panelTop = gridY + 8;

    this.add.text(panelX, panelTop, 'Build a Soldier', {
      ...text.subheading, fontSize: '16px',
    }).setOrigin(0, 0);

    const unitPatterns: { unit: string; pattern: string[][] }[] = this.cache.json.get('unitPatterns');
    const soldierPd = unitPatterns.find(p => p.unit === 'soldier')!;

    // Pattern box outline at bottom-left — 2×1 rect (row 3, cols 0–1)
    const patternTileSize = cellPx;
    const boxX = gridX;
    const boxY = gridY + 3 * patternTileSize;
    const boxGfx = this.add.graphics();
    boxGfx.lineStyle(2, 0xf0c040, 0.85);
    boxGfx.strokeRect(boxX - 2, boxY - 2, 2 * patternTileSize + 4, patternTileSize + 4);
    this.tweens.add({ targets: boxGfx, alpha: 0.3, yoyo: true, repeat: -1, duration: 600 });

    // "Build here" hint — below grid, with arrow + pattern diagram
    const hintY = gridY + displayH + 6;
    const arrowX = boxX + patternTileSize - 2;
    this.add.text(arrowX, hintY, '↑', {
      fontSize: '14px', color: palette.gold,
    }).setOrigin(0.5, 0);
    this.add.text(arrowX, hintY + 18, 'Build here:', {
      fontSize: '12px', color: palette.muted,
    }).setOrigin(0.5, 0);
    drawPatternDiagram(this, boxX, hintY + 36, soldierPd.pattern, 20);

    // Key ref
    const keyY = panelTop + 110;
    keyGlyph(this, panelX + 14, keyY, 'R');
    this.add.text(panelX + 28, keyY - 8, 'release troops', { fontSize: '11px', color: palette.muted }).setOrigin(0, 0);

    this.instrText = this.add.text(panelX + panelW / 2, gridY + 190, 'Swap blocks to form the pattern,\nthen press R.', {
      ...text.small,
      align: 'center',
      wordWrap: { width: panelW - 16 },
    }).setOrigin(0.5, 0);

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      const coords = this.grid.getGridCoordinates(pointer.x, pointer.y);
      if (coords) this.grid.touchBlockXY(coords.row, coords.col);
    });
  }

  private breakAccidentalMatch(): void {
    const g = this.grid;
    if (g.grid[4][0].color === 'steel') g.setTile(4, 0, 'wood');
    if (g.grid[3][0].color === 'wood')  g.setTile(3, 0, 'fire');
    if (g.grid[4][2].color === 'steel') g.setTile(4, 2, 'wood');
    if (g.grid[3][2].color === 'wood')  g.setTile(3, 2, 'fire');
  }

  private onUnitReleased(): void {
    if (this.deployed) return;
    this.deployed = true;
    this.spawnUnitWalkOff('soldier', () => {
      this.time.delayedCall(400, () => this.scene.start('tutorial-4'));
    });
  }

  update(): void {
    if (this.deployed) return;
    const actions = this.controller.getActions();
    if (actions.moveCursor) this.grid.moveCursor(actions.moveCursor.dx, actions.moveCursor.dy);
    if (actions.confirmSwap) this.grid.swapBlocks();
    if (actions.sendTroops) this.grid.resetGrid();

    const matches = this.grid.patternMatcher.matchPatterns();
    const hasSoldier = matches.some(m => m.unit === 'soldier');
    if (hasSoldier && !this.patternMatched) {
      this.patternMatched = true;
      this.instrText?.setText('Pattern complete!\nPress R to send your soldier.');
    } else if (!hasSoldier && this.patternMatched) {
      this.patternMatched = false;
      this.instrText?.setText('Swap blocks to form the pattern,\nthen press R.');
    }
  }
}
