import Phaser from 'phaser';
import { UnitPatternAtlas } from '../components/UnitPatternAtlas';
import { BaseTutorialScene } from '../tutorial/BaseTutorialScene';
import { buildRichContainer } from '../tutorial/tutorialUtils';
import { btn, palette, wireButton } from '../theme';

export class Tutorial6PracticeScene extends BaseTutorialScene {
  constructor() { super('tutorial-6'); }

  create(): void {
    const { height } = this.sys.game.config as { width: number; height: number };

    this.createGrid((unit) => { this.spawnUnitWalkOff(unit); });
    this.createKeyboard();
    this.addSkipButton();

    const { panelX, panelW } = this.layout;

    this.addPanelTitle('Free Practice!');

    buildRichContainer(this, panelX, this.panelContentY, [
      { text: 'Now you can ' }, { text: 'Practice', color: palette.gold, bold: true }, { text: ' building and releasing' },
      { newline: true },
      { text: 'your units before trying it in a ' }, { text: 'real battle', color: palette.gold, bold: true }, { text: '.' },
      { newline: true },
      { newline: true },
      { text: 'Forgot the patterns?', color: palette.gold, bold: true }, { text: ' Don\'t worry:' },
      { newline: true },
      { text: 'hold ' }, { key: 'V' }, { text: ' any time to display the' },
      { newline: true },
      { text: 'Unit Atlas', color: palette.gold, bold: true }, { text: ' over the grid.' },
    ], panelW);

    const { gridX, gridY } = this.layout;
    const atlasWidth = this.grid.cols * this.grid.cellSize * this.grid.scaleX * 2;
    const atlasHeight = this.grid.rows * this.grid.cellSize * this.grid.scaleY * 2;
    const unitPatternAtlas = new UnitPatternAtlas(this, gridX, gridY, atlasWidth, atlasHeight);
    unitPatternAtlas.setVisible(false);
    this.input.keyboard!.on('keydown-V', () => unitPatternAtlas.setVisible(true));
    this.input.keyboard!.on('keyup-V', () => unitPatternAtlas.setVisible(false));

    const battleBtn = this.add.text(panelX + panelW / 2, height - 20, 'To Battle!', {
      ...btn.primary.style,
      fontSize: '20px',
      padding: { x: 28, y: 12 },
    }).setOrigin(0.5, 1).setInteractive();
    wireButton(battleBtn, btn.primary.hover, btn.primary.out);
    battleBtn.on('pointerdown', () => this.scene.start('game'));

    this.enableTouchInput();
  }

  update(): void {
    const actions = this.controller.getActions();
    if (actions.moveCursor) this.grid.moveCursor(actions.moveCursor.dx, actions.moveCursor.dy);
    if (actions.confirmSwap) this.grid.swapBlocks();
    if (actions.sendTroops) this.grid.resetGrid();
  }
}
