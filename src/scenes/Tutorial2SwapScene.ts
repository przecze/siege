import Phaser from 'phaser';
import { BaseTutorialScene } from '../tutorial/BaseTutorialScene';
import { buildRichContainer, ghostGridOutline, highlightCells, showGoodJobSplash, type RichPart } from '../tutorial/tutorialUtils';
import { palette } from '../theme';

const BLOCK_A = { row: 1, col: 2 };
const BLOCK_B = { row: 3, col: 4 };

const STEPS: RichPart[][] = [
  [{ text: 'Place your cursor over the ' }, { tile: 'steel' }, { text: ' block' }],
  [{ text: 'Now press ' }, { key: 'SPACE' }, { text: ' to ' }, { text: 'select it', color: palette.gold, bold: true }],
  [{ text: 'Now move your cursor to the ' }, { tile: 'wood' }, { text: ' block' }],
  [{ text: 'Press ' }, { key: 'SPACE' }, { text: ' again to ' }, { text: 'swap the blocks', color: palette.gold, bold: true }],
];

export class Tutorial2SwapScene extends BaseTutorialScene {
  private subStep = 0;
  private highlight!: Phaser.GameObjects.Graphics;
  private advanced = false;
  private stepContainers: Phaser.GameObjects.Container[] = [];

  constructor() { super('tutorial-2'); }

  create(): void {
    this.createGrid();
    this.grid.clearGrid();
    this.grid.setTile(BLOCK_A.row, BLOCK_A.col, 'steel');
    this.grid.setTile(BLOCK_B.row, BLOCK_B.col, 'wood');

    this.slideInGrid();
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

    const { panelX, panelW } = this.layout;

    this.addPanelTitle('Swapping blocks');

    this.stepContainers = STEPS.map((parts, i) =>
      buildRichContainer(this, panelX, this.panelContentY, parts, panelW, i !== 0)
    );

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

  private showGoodJob(): void {
    showGoodJobSplash(this, () => this.scene.start('tutorial-3'));
  }

  private advance(): void {
    this.stepContainers[this.subStep]?.setVisible(false);
    this.subStep++;
    if (this.subStep >= STEPS.length) {
      this.advanced = true;
      this.showGoodJob();
    } else {
      this.stepContainers[this.subStep]?.setVisible(true);
      this.refreshHighlight();
    }
  }

  update(): void {
    if (this.advanced) return;
    const actions = this.controller.getActions();

    if (actions.moveCursor && this.subStep !== 1 && this.subStep !== 3) {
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
