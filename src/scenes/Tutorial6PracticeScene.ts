import Phaser from 'phaser';
import { BaseTutorialScene } from '../tutorial/BaseTutorialScene';
import { patternHint } from '../tutorial/tutorialUtils';
import { btn, text, wireButton } from '../theme';

export class Tutorial6PracticeScene extends BaseTutorialScene {
  constructor() { super('tutorial-6'); }

  create(): void {
    const { width, height } = this.sys.game.config as { width: number; height: number };

    this.createGrid((unit) => { this.spawnUnitWalkOff(unit); });
    this.createKeyboard();
    this.addSkipButton();

    const unitPatterns: { unit: string; pattern: string[][] }[] = this.cache.json.get('unitPatterns');
    const { panelX, panelW, gridY } = this.layout;
    const panelTop = gridY + 8;

    this.add.text(panelX, panelTop, 'Patterns:', { ...text.subheading, fontSize: '15px' }).setOrigin(0, 0);
    ['soldier', 'archer', 'lancer'].forEach((u, i) => {
      patternHint(this, panelX, panelTop + 22 + i * 68, u, unitPatterns);
    });

    this.add.text(panelX + panelW / 2, gridY + 280, 'Build patterns and press R.\nUnits walk off to the right.', {
      ...text.small,
      align: 'center',
      wordWrap: { width: panelW - 16 },
    }).setOrigin(0.5, 0);

    const battleBtn = this.add.text(panelX + panelW / 2, height - 20, 'To Battle!', {
      ...btn.primary.style,
      fontSize: '20px',
      padding: { x: 28, y: 12 },
    }).setOrigin(0.5, 1).setInteractive();
    wireButton(battleBtn, btn.primary.hover, btn.primary.out);
    battleBtn.on('pointerdown', () => this.scene.start('game'));

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      const coords = this.grid.getGridCoordinates(pointer.x, pointer.y);
      if (coords) this.grid.touchBlockXY(coords.row, coords.col);
    });
  }

  update(): void {
    const actions = this.controller.getActions();
    if (actions.moveCursor) this.grid.moveCursor(actions.moveCursor.dx, actions.moveCursor.dy);
    if (actions.confirmSwap) this.grid.swapBlocks();
    if (actions.sendTroops) this.grid.resetGrid();
  }
}
