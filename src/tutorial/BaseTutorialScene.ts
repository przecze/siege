import Phaser from 'phaser';
import { Grid } from '../components/Grid';
import { KeyboardController } from '../input/KeyboardController';
import { btn, col, text, wireButton } from '../theme';


export interface TutorialLayout {
  gridX: number;
  gridY: number;
  displayW: number;
  displayH: number;
  panelX: number;
  panelW: number;
  scale: number;
  cellPx: number;
}

export abstract class BaseTutorialScene extends Phaser.Scene {
  protected grid!: Grid;
  protected controller!: KeyboardController;
  protected layout!: TutorialLayout;

  protected getLayout(): TutorialLayout {
    const { width, height } = this.sys.game.config as { width: number; height: number };
    const cellSize = height / 12;
    const scale = cellSize / 64;
    const cellPx = cellSize * scale;
    const displayW = 6 * cellPx;
    const displayH = 5 * cellPx;
    // Grid centered vertically, in left ~55% of screen
    const leftArea = width * 0.52;
    const gridX = Math.max(16, (leftArea - displayW) / 2);
    const gridY = (height - displayH) / 2;
    const panelX = leftArea + 8;
    const panelW = width - panelX - 12;
    return { gridX, gridY, displayW, displayH, panelX, panelW, scale, cellPx };
  }

  protected createGrid(onUnitReleased?: (unit: string) => void): Grid {
    const { width, height } = this.sys.game.config as { width: number; height: number };
    const cellSize = height / 12;
    const bg = this.add.graphics();
    bg.fillStyle(col.navyDeep, 1);
    bg.fillRect(0, 0, width, height);

    this.layout = this.getLayout();
    this.grid = new Grid(this, this.layout.gridX, this.layout.gridY, 5, 6, cellSize, onUnitReleased);
    this.grid.setScale(cellSize / 64);
    const unitPatterns = this.cache.json.get('unitPatterns');
    this.grid.patternMatcher.setPatterns(unitPatterns);
    this.grid.reshuffleUntilNoPatterns();
    this.grid.runPatternCheck();
    return this.grid;
  }

  protected createKeyboard(): KeyboardController {
    this.controller = new KeyboardController(this);
    return this.controller;
  }

  /** Renders the panel title at the top of the right-hand instruction area. */
  protected addPanelTitle(title: string, fontSize = '19px'): Phaser.GameObjects.Text {
    const { panelX, gridY } = this.layout;
    return this.add.text(panelX, gridY + 8, title, {
      ...text.subheading, fontSize,
    }).setOrigin(0, 0);
  }

  /** Y coordinate for the instruction content area, just below the panel title. */
  protected get panelContentY(): number {
    return this.layout.gridY + 40;
  }

  protected addSkipButton(): void {
    const { width } = this.sys.game.config as { width: number; height: number };
    const skipBtn = this.add.text(width - 12, 12, 'Skip to Game', { ...btn.ghost.style })
      .setOrigin(1, 0).setInteractive();
    wireButton(skipBtn, btn.ghost.hover, btn.ghost.out);
    skipBtn.on('pointerdown', () => this.scene.start('game'));
  }

  protected addNextButton(label: string, nextScene: string): Phaser.GameObjects.Text {
    const { width, height } = this.sys.game.config as { width: number; height: number };
    const nextBtn = this.add.text(width - 12, height - 12, label, { ...btn.primary.style })
      .setOrigin(1, 1).setInteractive();
    wireButton(nextBtn, btn.primary.hover, btn.primary.out);
    nextBtn.on('pointerdown', () => this.scene.start(nextScene));
    return nextBtn;
  }

  protected slideInGrid(skipPositions?: Set<string>): void {
    const offscreenX = -(this.grid.cols + 1) * this.grid.cellSize;
    for (let row = 0; row < this.grid.rows; row++) {
      for (let col = 0; col < this.grid.cols; col++) {
        if (skipPositions?.has(`${row},${col}`)) continue;
        const block = this.grid.grid[row][col];
        const targetX = block.x;
        block.x = offscreenX;
        const delay = (col + row * 0.3) * 60;
        this.tweens.add({ targets: block, x: targetX, duration: 400, ease: 'Quad.easeOut', delay });
      }
    }
  }

  protected enableTouchInput(): void {
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      const coords = this.grid.getGridCoordinates(pointer.x, pointer.y);
      if (coords) this.grid.touchBlockXY(coords.row, coords.col);
    });
  }

  protected spawnUnitWalkOff(unitKey: string, onComplete?: () => void, spawnAtGridBottom = false, walkDuration = 1400, explicitY?: number): void {
    const { width, height } = this.sys.game.config as { width: number; height: number };
    if (!this.layout) this.layout = this.getLayout();
    const { gridX, displayW, gridY, displayH } = this.layout;
    const startX = gridX + displayW + 8;
    const spawnY = explicitY ?? (spawnAtGridBottom ? gridY + displayH : gridY + displayH * 0.25);
    const originY = spawnAtGridBottom ? 1 : 0.5;
    const sprite = this.add.sprite(startX, spawnY, unitKey).setOrigin(0.5, originY).setScale(3).setAlpha(0);
    this.tweens.add({ targets: sprite, alpha: 1, duration: 150 });
    sprite.play({ key: `${unitKey}-run`, repeat: -1 });
    this.tweens.add({
      targets: sprite,
      x: width + 60,
      duration: walkDuration,
      ease: 'Linear',
      onComplete: () => { sprite.destroy(); onComplete?.(); },
    });
  }
}
