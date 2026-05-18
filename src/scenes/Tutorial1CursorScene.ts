import Phaser from 'phaser';
import { BaseTutorialScene } from '../tutorial/BaseTutorialScene';
import { ghostGridOutline, keyGlyph } from '../tutorial/tutorialUtils';
import { palette, text } from '../theme';

export class Tutorial1CursorScene extends BaseTutorialScene {
  private arrowCount = 0;
  private progressText!: Phaser.GameObjects.Text;
  private advanced = false;

  constructor() { super('tutorial-1'); }

  create(): void {
    this.createGrid();
    this.grid.clearGrid();
    ghostGridOutline(this, this.grid);

    this.createKeyboard();
    this.addSkipButton();
    this.addNextButton('Next →', 'tutorial-2');

    const { panelX, panelW, gridY, displayH } = this.layout;
    const panelTop = gridY + 8;

    this.add.text(panelX + panelW / 2, panelTop, 'Move the cursor', {
      ...text.subheading, fontSize: '16px',
    }).setOrigin(0.5, 0);

    const arrowY = panelTop + 30;
    const cx = panelX + panelW / 2;
    keyGlyph(this, cx, arrowY, '↑');
    keyGlyph(this, cx - 28, arrowY + 26, '←');
    keyGlyph(this, cx,       arrowY + 26, '↓');
    keyGlyph(this, cx + 28, arrowY + 26, '→');

    this.add.text(panelX + panelW / 2, arrowY + 62, 'arrow keys', {
      fontSize: '11px', color: palette.muted,
    }).setOrigin(0.5, 0);

    this.progressText = this.add.text(
      panelX + panelW / 2,
      gridY + displayH * 0.65,
      '0 / 5 moves',
      { ...text.dim, align: 'center', fontSize: '13px' },
    ).setOrigin(0.5, 0.5);

    ['UP', 'DOWN', 'LEFT', 'RIGHT'].forEach(key => {
      this.input.keyboard!.on(`keydown-${key}`, () => this.onArrow());
    });

    this.events.on('shutdown', () => {
      this.registry.set('tutCursor', this.grid.getCursor());
    });
  }

  private onArrow(): void {
    if (this.advanced) return;
    this.arrowCount++;
    const shown = Math.min(this.arrowCount, 5);
    this.progressText.setText(`${shown} / 5 moves`);
    if (this.arrowCount >= 5) {
      this.advanced = true;
      this.time.delayedCall(400, () => this.scene.start('tutorial-2'));
    }
  }

  update(): void {
    const actions = this.controller.getActions();
    if (actions.moveCursor) this.grid.moveCursor(actions.moveCursor.dx, actions.moveCursor.dy);
  }
}
