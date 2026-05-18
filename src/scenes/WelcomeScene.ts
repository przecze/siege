import Phaser from 'phaser';
import { Grid } from '../components/Grid';
import { palette, col, text, btn, wireButton } from '../theme';

export class WelcomeScene extends Phaser.Scene {
  private grid!: Grid;
  private soldier!: Phaser.GameObjects.Sprite;
  private soldierStartX = 0;
  private animating = false;

  constructor() { super('welcome'); }

  create(): void {
    const { width, height } = this.sys.game.config as { width: number; height: number };

    this.add.rectangle(0, 0, width, height, col.navyDeep).setOrigin(0, 0);

    const bgGfx = this.add.graphics();
    bgGfx.lineStyle(1, col.navyLight, 0.35);
    for (let x = 0; x < width; x += 40) { bgGfx.moveTo(x, 0); bgGfx.lineTo(x, height); }
    for (let y = 0; y < height; y += 40) { bgGfx.moveTo(0, y); bgGfx.lineTo(width, y); }
    bgGfx.strokePath();

    this.add.text(width / 2, 44, 'Welcome to Siege', {
      ...text.title, fontSize: '44px',
    }).setOrigin(0.5);

    this.add.text(width / 2, 92, 'a tug-of-war crafting game', {
      fontSize: '16px', color: palette.steelLight, fontStyle: 'italic',
    }).setOrigin(0.5);

    // Real grid — left portion, vertically centred in the play area below the title
    const cellSize = (height as number) / 12;
    const gridDisplayH = 5 * cellSize * (cellSize / 64);
    const gridY = 115 + (height * 0.55 - gridDisplayH) / 2;

    this.grid = new Grid(this, 10, gridY, 5, 6, cellSize, () => this.onSoldierReleased());
    this.grid.setScale(cellSize / 64);

    const unitPatterns = this.cache.json.get('unitPatterns');
    this.grid.patternMatcher.setPatterns(unitPatterns);
    this.grid.reshuffleUntilNoPatterns();
    this.grid.runPatternCheck();

    // Soldier walk-off sprite — starts at right edge of grid
    const gridDisplayW = 6 * cellSize * (cellSize / 64);
    this.soldierStartX = 10 + gridDisplayW;
    this.soldier = this.add.sprite(this.soldierStartX, gridY + gridDisplayH * 0.45, 'soldier')
      .setScale(4).setVisible(false);

    // Buttons
    const btnY = height * 0.84;
    const startBtn = this.add.text(width / 2, btnY, 'Start Tutorial', {
      ...btn.primary.style, fontSize: '20px',
    }).setOrigin(0.5).setInteractive();
    wireButton(startBtn, btn.primary.hover, btn.primary.out);
    startBtn.on('pointerdown', () => this.scene.start('tutorial-1'));

    const skipBtn = this.add.text(width / 2, btnY + 52, 'Jump to Game', {
      ...btn.ghost.style, fontSize: '15px',
    }).setOrigin(0.5).setInteractive();
    wireButton(skipBtn, btn.ghost.hover, btn.ghost.out);
    skipBtn.on('pointerdown', () => this.scene.start('game'));

    this.add.text(width / 2, height - 18,
      'Siege Remake by Jan Czechowski (janczechowski.com)  ·  Original by Fallen Angel Industries',
      { fontSize: '10px', color: palette.muted },
    ).setOrigin(0.5, 1);

    this.time.delayedCall(700, () => this.runAnimation());
  }

  private runAnimation(): void {
    if (this.animating) return;
    this.animating = true;

    const g = this.grid;
    if (g.grid[4][0].color === 'steel') g.setTile(4, 0, 'magic');
    if (g.grid[4][1].color === 'wood')  g.setTile(4, 1, 'magic');
    g.setTile(1, 0, 'steel');
    g.setTile(1, 1, 'wood');

    const MOVE = 550;  // ms to tween cursor one destination
    const PAUSE = 400; // ms pause before acting

    g.setCursor(1, 0);
    this.time.delayedCall(PAUSE, () => {
      g.swapBlocks(); // select steel
      g.tweenCursorTo(4, 0, MOVE, () => {
        this.time.delayedCall(PAUSE, () => {
          g.swapBlocks(); // drop steel at (4,0)
          this.time.delayedCall(PAUSE, () => {
            g.tweenCursorTo(1, 1, MOVE, () => {
              this.time.delayedCall(PAUSE, () => {
                g.swapBlocks(); // select wood
                g.tweenCursorTo(4, 1, MOVE, () => {
                  this.time.delayedCall(PAUSE, () => {
                    g.swapBlocks(); // drop wood → overlay fires!
                    this.time.delayedCall(2000, () => g.resetGrid());
                  });
                });
              });
            });
          });
        });
      });
    });
  }

  private onSoldierReleased(): void {
    const { width } = this.sys.game.config as { width: number; height: number };
    this.soldier.setVisible(true).setAlpha(0).setFlipX(false);
    this.tweens.add({ targets: this.soldier, alpha: 1, duration: 180 });
    this.soldier.play({ key: 'soldier-run', repeat: -1 });
    this.tweens.add({
      targets: this.soldier,
      x: width + 80,
      duration: 2800,
      ease: 'Linear',
      onComplete: () => {
        this.soldier.setVisible(false);
        this.soldier.setX(this.soldierStartX);
        this.animating = false;
        this.time.delayedCall(1000, () => this.runAnimation());
      },
    });
  }
}
