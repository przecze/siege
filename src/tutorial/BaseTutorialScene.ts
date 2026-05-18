import Phaser from 'phaser';
import { Grid } from '../components/Grid';
import { KeyboardController } from '../input/KeyboardController';
import { btn, col, drawPanel, text, wireButton } from '../theme';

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
  private instrPanel!: Phaser.GameObjects.Graphics;
  protected instrText!: Phaser.GameObjects.Text;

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

  /** Places an instruction panel to the right of the grid. Returns the text object. */
  protected addInstructionPanel(instruction: string): Phaser.GameObjects.Text {
    if (!this.layout) this.layout = this.getLayout();
    const { height } = this.sys.game.config as { width: number; height: number };
    const { panelX, panelW, gridY, displayH } = this.layout;

    const panelH = Math.min(180, displayH * 0.55);
    const panelY = gridY + displayH * 0.1;

    const gfx = this.add.graphics();
    drawPanel(gfx, panelX, panelY, panelW, panelH, 8);
    this.instrPanel = gfx;

    const t = this.add.text(panelX + panelW / 2, panelY + panelH / 2, instruction, {
      ...text.small,
      align: 'center',
      wordWrap: { width: panelW - 24 },
    }).setOrigin(0.5, 0.5);
    this.instrText = t;
    return t;
  }

  /** Moves the instruction panel lower — call once units start spawning in that area. */
  protected lowerInstructionPanel(): void {
    if (!this.layout) return;
    const { gridY, displayH } = this.layout;
    const targetY = gridY + displayH * 0.65;
    if (this.instrText) {
      this.tweens.add({ targets: this.instrText, y: targetY + 40, duration: 250, ease: 'Quad.easeOut' });
    }
  }

  protected spawnUnitWalkOff(unitKey: string, onComplete?: () => void): void {
    const { width, height } = this.sys.game.config as { width: number; height: number };
    if (!this.layout) this.layout = this.getLayout();
    const { gridX, displayW, gridY, displayH } = this.layout;
    const startX = gridX + displayW + 8;
    // spawn in upper-right panel area
    const spawnY = gridY + displayH * 0.25;
    const sprite = this.add.sprite(startX, spawnY, unitKey).setScale(3).setAlpha(0);
    this.tweens.add({ targets: sprite, alpha: 1, duration: 150 });
    sprite.play({ key: `${unitKey}-run`, repeat: -1 });
    this.tweens.add({
      targets: sprite,
      x: width + 60,
      duration: 1400,
      ease: 'Linear',
      onComplete: () => { sprite.destroy(); onComplete?.(); },
    });
    this.lowerInstructionPanel();
  }
}
