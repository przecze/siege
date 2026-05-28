import Phaser from 'phaser';
import { Grid } from '../components/Grid';
import { UnitPatternAtlas } from '../components/UnitPatternAtlas';
import { Battlefield } from '../battlefield/Battlefield';
import { HealthTracker } from '../components/HealthTracker';
import { KeyboardController } from '../input/KeyboardController';
import { palette, btn, text, wireButton } from '../theme';
import { isPortrait } from '../index';

export class GameScene extends Phaser.Scene {
  private grid!: Grid;
  private unitPatternAtlas!: UnitPatternAtlas;
  battlefield!: Battlefield;
  private healthTracker!: HealthTracker;
  private controller!: KeyboardController;
  private endText!: Phaser.GameObjects.Text;
  private isPaused = false;
  private isCountingDown = true;
  difficulty = 5;

  constructor() {
    super('game');
    (window as Window & { b?: GameScene }).b = this;
  }

  create(data: { difficulty?: number }): void {
    const W = this.scale.width;
    const H = this.scale.height;
    const portrait = isPortrait();

    const bg = this.add.image(0, 0, 'background').setOrigin(0, 0);
    bg.setDisplaySize(W, H).setScrollFactor(0);

    let cellSize: number;
    let gridX: number;
    let gridY: number;
    let containerScale: number;
    let hudX: number;
    let hudPanelW: number;
    let spawnY: number;

    if (portrait) {
      const ROWS = 5;
      const COLS = 6;
      cellSize = Math.floor(Math.min(W / COLS, H / (3 * ROWS)));
      containerScale = 1;
      gridX = Math.floor((W - COLS * cellSize) / 2);
      gridY = H - ROWS * cellSize - 48;
      hudX = 0;
      hudPanelW = W - 4;
      spawnY = Math.floor(H * 5 / 12);
    } else {
      cellSize = Math.floor(H / 12);
      containerScale = cellSize / 64;
      gridX = 0;
      gridY = 0;
      hudX = Math.floor(W / 3);
      hudPanelW = Math.floor(W / 3) - 4;
      spawnY = Math.floor(H * 5 / 6);
    }

    this.grid = new Grid(this, gridX, gridY, 5, 6, cellSize, (unit) => this.battlefield.spawnUnit(unit, 'L'));
    this.grid.cellSize = cellSize;
    this.grid.setPosition(gridX, gridY);
    this.grid.setScale(containerScale);

    if (!portrait) {
      const sendBtn = this.add.text(
        cellSize * this.grid.scaleY * 0.5,
        cellSize * this.grid.scaleX * 5.3,
        'Send Troops',
        { ...btn.primary.style, fontSize: '14px' },
      ).setOrigin(0, 0).setInteractive().on('pointerdown', () => this.grid.resetGrid())
        .setVisible(!this.sys.game.device.os.desktop);
      wireButton(sendBtn, btn.primary.hover, btn.primary.out);
    }

    this.controller = new KeyboardController(this);

    this.input.keyboard!.on('keydown-S', this.slowGame, this);
    this.input.keyboard!.on('keydown-P', this.togglePause, this);
    this.input.keyboard!.on('keydown-T', () => { this.battlefield.timer = 5; });
    this.input.keyboard!.on('keydown-MINUS', () => {
      this.difficulty = Math.max(1, this.difficulty - 1);
      this.healthTracker.updateDifficulty(this.difficulty);
      this.battlefield.updateDifficulty(this.difficulty);
    });
    this.input.keyboard!.on('keydown-PLUS', () => {
      this.difficulty = Math.min(10, this.difficulty + 1);
      this.healthTracker.updateDifficulty(this.difficulty);
      this.battlefield.updateDifficulty(this.difficulty);
    });

    const atlasWidth = this.grid.cols * this.grid.cellSize * this.grid.scaleX * 2;
    const atlasHeight = this.grid.rows * this.grid.cellSize * this.grid.scaleY * 2;
    this.unitPatternAtlas = new UnitPatternAtlas(this, 0, 0, atlasWidth, atlasHeight);
    this.input.keyboard!.on('keydown-V', () => {
      this.unitPatternAtlas.setVisible(true);
      this.grid.craftAreaBorder.setVisible(false);
    });
    this.input.keyboard!.on('keyup-V', () => {
      this.unitPatternAtlas.setVisible(false);
      this.grid.craftAreaBorder.setVisible(true);
    });

    let swipeStartX = 0;
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      swipeStartX = pointer.x;
    });
    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      const coords = this.grid.getGridCoordinates(pointer.x, pointer.y);
      if (!coords) return;
      if (pointer.x - swipeStartX > 60) {
        this.grid.resetGrid();
      } else {
        this.grid.touchBlockXY(coords.row, coords.col);
      }
    });

    const unitPatterns = this.cache.json.get('unitPatterns');
    this.grid.patternMatcher.setPatterns(unitPatterns);
    this.grid.runPatternCheck();

    this.battlefield = new Battlefield(this, spawnY);
    this.events.once('shutdown', () => this.battlefield.destroy());

    this.healthTracker = new HealthTracker(
      this,
      hudX,
      0,
      this.battlefield.playerHealth,
      this.battlefield.enemyCastle.health,
      this.battlefield.timer,
      hudPanelW,
    );

    this.difficulty = data.difficulty ?? 5;
    this.battlefield.updateDifficulty(this.difficulty);
    this.healthTracker.updateDifficulty(this.difficulty);

    this.endText = this.add.text(
      W / 2,
      H / 2,
      '',
      { ...text.heading, align: 'center', backgroundColor: palette.navyDeep, padding: { x: 32, y: 20 }, wordWrap: { width: W * 0.8 } },
    ).setOrigin(0.5, 0.5).setVisible(false);

    this.startCountdown();
  }

  private startCountdown(): void {
    const cx = this.scale.width / 2;
    const cy = this.scale.height / 2;

    const overlay = this.add.rectangle(cx, cy,
      this.scale.width,
      this.scale.height,
      0x000a14, 0.55,
    ).setDepth(100);

    const label = this.add.text(cx, cy, '3', {
      ...text.heading,
      fontSize: '96px',
      color: palette.gold,
      stroke: palette.navyDeep,
      strokeThickness: 8,
      align: 'center',
    }).setOrigin(0.5, 0.5).setDepth(101);

    const steps = ['3', '2', '1', 'BATTLE!'];
    let step = 0;

    const tick = (): void => {
      label.setText(steps[step]);
      label.setAlpha(1);
      this.tweens.add({
        targets: label,
        alpha: 0,
        scaleX: 1.6,
        scaleY: 1.6,
        duration: 800,
        ease: 'Cubic.easeIn',
        onComplete: () => {
          label.setScale(1);
          step++;
          if (step < steps.length) {
            tick();
          } else {
            overlay.destroy();
            label.destroy();
            this.isCountingDown = false;
          }
        },
      });
    };

    tick();
  }

  private slowGame(): void {
    this.physics.world.timeScale *= 0.5;
  }

  private togglePause(): void {
    if (this.isPaused) this.physics.resume();
    else this.physics.pause();
    this.isPaused = !this.isPaused;
  }

  update(): void {
    if (this.isCountingDown) return;

    if (this.battlefield.gameOver) {
      let msg: string;
      if (this.battlefield.enemyCastle.health <= 0) msg = 'You win! Enemy castle is destroyed.';
      else if (this.battlefield.playerHealth <= 0) msg = 'You lose! Your castle is destroyed.';
      else msg = "Time's up!";
      const restartHint = this.sys.game.device.os.desktop ? "\nPress 'R' to restart." : '\nTap to restart.';
      this.endText.setText(msg + restartHint).setVisible(true);
      if (this.sys.game.device.os.desktop) {
        this.input.keyboard!.once('keydown-R', () => this.scene.restart({ difficulty: this.difficulty }));
      } else {
        this.input.once('pointerdown', () => this.scene.restart({ difficulty: this.difficulty }));
      }
    } else if (!this.isPaused) {
      const actions = this.controller.getActions();
      if (actions.moveCursor) this.grid.moveCursor(actions.moveCursor.dx, actions.moveCursor.dy);
      if (actions.confirmSwap) this.grid.swapBlocks();
      if (actions.sendTroops) this.grid.resetGrid();

      this.battlefield.update();
      this.healthTracker.updatePlayerHealth(this.battlefield.playerHealth);
      this.healthTracker.updateEnemyHealth(this.battlefield.enemyCastle.health);

      const minutes = Math.floor(this.battlefield.timer / 60);
      const seconds = Math.floor(this.battlefield.timer % 60);
      this.healthTracker.updateTimer(`${minutes}:${seconds < 10 ? '0' : ''}${seconds}`);
    }
  }
}
