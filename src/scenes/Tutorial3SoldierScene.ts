import Phaser from 'phaser';
import { BaseTutorialScene } from '../tutorial/BaseTutorialScene';
import { buildRichContainer, drawPatternDiagram, ghostGridOutline, highlightRect, showGoodJobSplash } from '../tutorial/tutorialUtils';
import { palette } from '../theme';

export class Tutorial3SoldierScene extends BaseTutorialScene {
  private patternMatched = false;
  private deployed = false;
  private step1Container!: Phaser.GameObjects.Container;
  private step2Container!: Phaser.GameObjects.Container;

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

    const skipPositions = savedBlocks
      ? new Set([
          `${savedBlocks.blockA.row},${savedBlocks.blockA.col}`,
          `${savedBlocks.blockB.row},${savedBlocks.blockB.col}`,
        ])
      : undefined;
    this.slideInGrid(skipPositions);

    ghostGridOutline(this, this.grid);
    this.createKeyboard();
    this.addSkipButton();
    this.addNextButton('Next →', 'tutorial-4');

    const { panelX, panelW, gridX, gridY, displayH, cellPx } = this.layout;

    this.addPanelTitle('Build a Soldier');

    const unitPatterns: { unit: string; pattern: string[][] }[] = this.cache.json.get('unitPatterns');
    const soldierPd = unitPatterns.find(p => p.unit === 'soldier')!;

    const patternTileSize = cellPx;
    const boxX = gridX;
    const boxY = gridY + 4 * patternTileSize;
    highlightRect(this, boxX, boxY, 2 * patternTileSize, patternTileSize);

    // Arrow + pattern diagram below grid
    const hintY = gridY + displayH + 6;
    const arrowX = boxX + patternTileSize - 2;
    this.add.text(arrowX, hintY, '↑', { fontSize: '14px', color: palette.gold }).setOrigin(0.5, 0);
    this.add.text(arrowX, hintY + 18, 'Place here:', { fontSize: '12px', color: palette.muted }).setOrigin(0.5, 0);
    drawPatternDiagram(this, boxX, hintY + 36, soldierPd.pattern, 20);

    this.step1Container = buildRichContainer(this, panelX, this.panelContentY, [
      { text: 'Using your new block swapping skill, build the ' },
      { text: 'soldier pattern', color: palette.gold, bold: true },
      { newline: true },
      { tile: 'steel' }, { tile: 'wood' },
      { newline: true },
      { text: 'in the ' }, { text: 'bottom-left corner', color: palette.gold, bold: true }, { text: ' of the grid' },
    ], panelW);

    this.step2Container = buildRichContainer(this, panelX, this.panelContentY, [
      { text: 'Pattern complete!', color: palette.playerGreen, bold: true },
      { newline: true },
      { text: 'Press' }, { key: 'R' }, { text: 'to release your new unit!' },
    ], panelW, true);

    this.enableTouchInput();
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
    this.grid.reshuffleUntilNoPatterns();
    this.grid.runPatternCheck();
    this.spawnUnitWalkOff('soldier', undefined, true, 2600);
    showGoodJobSplash(this, () => this.scene.start('tutorial-4'));
  }

  update(): void {
    if (this.deployed) return;
    const actions = this.controller.getActions();
    if (!this.patternMatched) {
      if (actions.moveCursor) this.grid.moveCursor(actions.moveCursor.dx, actions.moveCursor.dy);
      if (actions.confirmSwap) this.grid.swapBlocks();
    }
    if (actions.sendTroops) this.grid.resetGrid();

    const matches = this.grid.patternMatcher.matchPatterns();
    const hasSoldier = matches.some(m => m.unit === 'soldier');
    if (hasSoldier && !this.patternMatched) {
      this.patternMatched = true;
      this.step1Container.setVisible(false);
      this.step2Container.setVisible(true);
    } else if (!hasSoldier && this.patternMatched) {
      this.patternMatched = false;
      this.step2Container.setVisible(false);
      this.step1Container.setVisible(true);
    }
  }
}
