import Phaser from 'phaser';
import { BaseTutorialScene } from '../tutorial/BaseTutorialScene';
import { ghostGridOutline, highlightCells, keyGlyph } from '../tutorial/tutorialUtils';
import { palette, text } from '../theme';

const BLOCK_A = { row: 1, col: 2 };
const BLOCK_B = { row: 3, col: 4 };

const INSTRUCTIONS = [
  'Navigate to the steel block.',
  'Press SPACE to select it.',
  'Navigate to the wood block.',
  'Press SPACE to swap them.',
];

export class Tutorial2SwapScene extends BaseTutorialScene {
  private subStep = 0;
  private highlight!: Phaser.GameObjects.Graphics;
  private advanced = false;

  constructor() { super('tutorial-2'); }

  create(): void {
    this.createGrid();
    this.grid.clearGrid();
    this.grid.setTile(BLOCK_A.row, BLOCK_A.col, 'steel');
    this.grid.setTile(BLOCK_B.row, BLOCK_B.col, 'wood');
    const savedCursor = this.registry.get('tutCursor') as { row: number; col: number } | undefined;
    if (savedCursor) {
      this.grid.setCursor(savedCursor.row, savedCursor.col);
    } else {
      this.grid.setCursor(BLOCK_A.row, BLOCK_A.col);
    }
    ghostGridOutline(this, this.grid);

    this.createKeyboard();
    this.addSkipButton();
    this.addNextButton('Next →', 'tutorial-3');

    const { panelX, panelW, gridY } = this.layout;
    const panelTop = gridY + 8;
    const cx = panelX + panelW / 2;

    this.add.text(panelX, panelTop, 'Swapping blocks', {
      ...text.subheading, fontSize: '16px',
    }).setOrigin(0, 0);

    // Key reference block
    const keyY = panelTop + 32;
    keyGlyph(this, cx - 40, keyY, '↑↓←→');
    this.add.text(cx - 16, keyY - 8, 'move', { fontSize: '11px', color: palette.muted }).setOrigin(0, 0);
    keyGlyph(this, cx - 40, keyY + 28, 'SPACE');
    this.add.text(cx - 16, keyY + 20, 'select / swap', { fontSize: '11px', color: palette.muted }).setOrigin(0, 0);

    this.instrText = this.add.text(panelX + panelW / 2, gridY + 160, INSTRUCTIONS[0], {
      ...text.small,
      align: 'center',
      wordWrap: { width: panelW - 16 },
    }).setOrigin(0.5, 0);

    this.refreshHighlight();

    this.events.on('shutdown', () => {
      this.registry.set('tutCursor', this.grid.getCursor());
      this.registry.set('tutBlocks', {
        blockA: { ...BLOCK_A, color: this.grid.grid[BLOCK_A.row][BLOCK_A.col].color },
        blockB: { ...BLOCK_B, color: this.grid.grid[BLOCK_B.row][BLOCK_B.col].color },
      });
    });
  }

  private refreshHighlight(): void {
    if (this.highlight) this.highlight.destroy();
    const target = this.subStep <= 1 ? BLOCK_A : BLOCK_B;
    this.highlight = highlightCells(this, this.grid, [target]);
  }

  private advance(): void {
    this.subStep++;
    if (this.subStep >= INSTRUCTIONS.length) {
      this.advanced = true;
      this.time.delayedCall(500, () => this.scene.start('tutorial-3'));
    } else {
      this.instrText.setText(INSTRUCTIONS[this.subStep]);
      this.refreshHighlight();
    }
  }

  update(): void {
    if (this.advanced) return;
    const actions = this.controller.getActions();

    if (actions.moveCursor) {
      this.grid.moveCursor(actions.moveCursor.dx, actions.moveCursor.dy);
      const cur = this.grid.getCursor();
      if (this.subStep === 0 && cur.row === BLOCK_A.row && cur.col === BLOCK_A.col) this.advance();
      if (this.subStep === 2 && cur.row === BLOCK_B.row && cur.col === BLOCK_B.col) this.advance();
    }

    if (actions.confirmSwap) {
      const cur = this.grid.getCursor();
      const onAllowed = (cur.row === BLOCK_A.row && cur.col === BLOCK_A.col) ||
                        (cur.row === BLOCK_B.row && cur.col === BLOCK_B.col);
      if (onAllowed) {
        if (this.subStep === 1) { this.grid.swapBlocks(); this.advance(); }
        else if (this.subStep === 3) { this.grid.swapBlocks(); this.advance(); }
      }
    }
  }
}
