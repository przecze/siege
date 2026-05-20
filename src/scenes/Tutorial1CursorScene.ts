import Phaser from 'phaser';
import { BaseTutorialScene } from '../tutorial/BaseTutorialScene';
import { ghostGridOutline, keyGlyph, showGoodJobSplash } from '../tutorial/tutorialUtils';
import { col, palette } from '../theme';

const TOTAL_MOVES = 5;

export class Tutorial1CursorScene extends BaseTutorialScene {
  private moveCount = 0;
  private encouraged = false;
  private advanced = false;
  private encourageText!: Phaser.GameObjects.Text;
  private progressGfx!: Phaser.GameObjects.Graphics;
  private barX = 0;
  private barY = 0;
  private barW = 0;

  constructor() { super('tutorial-1'); }

  create(): void {
    this.createGrid();
    this.grid.clearGrid();
    ghostGridOutline(this, this.grid);

    this.createKeyboard();
    this.addSkipButton();
    this.addNextButton('Next →', 'tutorial-2');

    const { panelX, panelW } = this.layout;
    const cx = panelX + panelW / 2;
    const contentY = this.panelContentY;

    this.addPanelTitle('Move the cursor');

    const arrowCluster = this.add.container(cx - 46, contentY + 14);
    arrowCluster.add(keyGlyph(this, 0, 0, '↑'));
    arrowCluster.add(keyGlyph(this, -26, 26, '←'));
    arrowCluster.add(keyGlyph(this, 0,   26, '↓'));
    arrowCluster.add(keyGlyph(this, 26,  26, '→'));

    const wasdCluster = this.add.container(cx + 46, contentY + 14);
    wasdCluster.add(keyGlyph(this, 0, 0, 'W'));
    wasdCluster.add(keyGlyph(this, -26, 26, 'A'));
    wasdCluster.add(keyGlyph(this, 0,   26, 'S'));
    wasdCluster.add(keyGlyph(this, 26,  26, 'D'));

    this.add.text(cx, contentY + 62, 'also hjkl for vim nerds', {
      fontSize: '10px', color: palette.muted,
    }).setOrigin(0.5, 0);

    this.encourageText = this.add.text(cx, contentY + 80, 'Good job!\nMove around some more', {
      fontSize: '12px', color: palette.playerGreen,
      align: 'center', wordWrap: { width: panelW - 8 },
    }).setOrigin(0.5, 0).setAlpha(0);

    const pad = 16;
    this.barX = panelX + pad;
    this.barY = contentY + 120;
    this.barW = panelW - pad * 2;
    this.progressGfx = this.add.graphics();
    this.drawProgressBar(0);

    ['UP', 'DOWN', 'LEFT', 'RIGHT', 'W', 'A', 'S', 'D', 'H', 'J', 'K', 'L'].forEach(key => {
      this.input.keyboard!.on(`keydown-${key}`, () => this.onMove());
    });

    this.events.on('shutdown', () => {
      this.registry.set('tutCursor', this.grid.getCursor());
    });
  }

  private drawProgressBar(filled: number): void {
    const gfx = this.progressGfx;
    gfx.clear();
    const gap = 4;
    const segW = (this.barW - gap * (TOTAL_MOVES - 1)) / TOTAL_MOVES;
    const segH = 6;
    const r = 3;
    for (let i = 0; i < TOTAL_MOVES; i++) {
      const x = this.barX + i * (segW + gap);
      if (i < filled) {
        gfx.fillStyle(col.gold, 1);
      } else {
        gfx.fillStyle(col.navyLight, 1);
      }
      gfx.fillRoundedRect(x, this.barY, segW, segH, r);
    }
  }

  private onMove(): void {
    if (this.advanced) return;
    this.moveCount = Math.min(this.moveCount + 1, TOTAL_MOVES);

    this.drawProgressBar(this.moveCount);

    if (!this.encouraged) {
      this.encouraged = true;
      this.tweens.add({ targets: this.encourageText, alpha: 1, duration: 350, ease: 'Quad.easeOut' });
    }

    if (this.moveCount >= TOTAL_MOVES) {
      this.advanced = true;
      this.time.delayedCall(500, () => showGoodJobSplash(this, () => this.scene.start('tutorial-2')));
    }
  }

  update(): void {
    const actions = this.controller.getActions();
    if (actions.moveCursor) this.grid.moveCursor(actions.moveCursor.dx, actions.moveCursor.dy);
  }
}
