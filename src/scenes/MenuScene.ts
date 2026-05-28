import Phaser from 'phaser';
import { palette, col, text, wireButton } from '../theme';

const BTN_W = 300;
const BTN_H = 52;
const SPRITE_SIZE = 32;

const BUTTONS = [
  { label: 'Play',      scene: 'game',          element: 'wood',  bgOut: 0x1a3020, bgHover: 0x2a5030, borderOut: col.playerGreen },
  { label: 'Tutorial',  scene: 'welcome',        element: 'magic', bgOut: 0x1a1a38, bgHover: 0x2a2a58, borderOut: col.steelLight },
  { label: 'Changelog', scene: 'changelog-view', element: 'steel', bgOut: 0x1a2030, bgHover: 0x2a3050, borderOut: col.steel },
  { label: 'About',     scene: 'about',          element: 'fire',  bgOut: 0x301a1a, bgHover: 0x502a2a, borderOut: col.crimson },
] as const;

export class MenuScene extends Phaser.Scene {
  constructor() { super('menu'); }

  create(): void {
    const W = this.scale.width;
    const H = this.scale.height;
    const cx = W / 2;

    this.add.rectangle(0, 0, W, H, col.navyDeep).setOrigin(0, 0);

    const bgGfx = this.add.graphics();
    bgGfx.lineStyle(1, col.navyLight, 0.25);
    for (let x = 0; x < W; x += 40) { bgGfx.moveTo(x, 0); bgGfx.lineTo(x, H); }
    for (let y = 0; y < H; y += 40) { bgGfx.moveTo(0, y); bgGfx.lineTo(W, y); }
    bgGfx.strokePath();

    this.add.text(cx, H * 0.28, 'SIEGE', {
      ...text.title, fontSize: '96px',
    }).setOrigin(0.5);

    const startY = H * 0.54;
    const gap = BTN_H + 14;

    BUTTONS.forEach(({ label, scene, element, bgOut, bgHover, borderOut }, i) => {
      const y = startY + i * gap;
      const isTutorial = label === 'Tutorial';
      const onClick = isTutorial && !this.sys.game.device.os.desktop
        ? () => this.showMobileTutorialDialog(cx, H)
        : () => this.scene.start(scene);
      this.makeButton(cx, y, label, element, bgOut, bgHover, borderOut, onClick);
    });

  }

  private showMobileTutorialDialog(cx: number, H: number): void {
    const W = this.scale.width;
    const overlay = this.add.rectangle(cx, H / 2, W, H, 0x000a14, 0.7).setInteractive();
    const boxW = Math.min(W - 40, 340);
    const box = this.add.rectangle(cx, H / 2, boxW, 160, 0x001122)
      .setStrokeStyle(1.5, 0xffd700, 0.8);
    const msg = this.add.text(cx, H / 2 - 30,
      'Full interactive tutorial not available on mobile.\n\nTap to select / swap blocks.\nSwipe right to release troops.',
      { fontSize: '15px', color: '#e8e8d0', align: 'center', wordWrap: { width: boxW - 32 } },
    ).setOrigin(0.5);
    const dismiss = this.add.text(cx, H / 2 + 56, 'Got it', {
      fontSize: '16px', fontStyle: 'bold', color: '#ffd700',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    dismiss.on('pointerdown', () => {
      overlay.destroy(); box.destroy(); msg.destroy(); dismiss.destroy();
    });
  }

  private makeButton(
    cx: number, cy: number,
    label: string, element: string,
    bgOut: number, bgHover: number, borderColor: number,
    onClick: () => void,
  ): void {
    // Background rect — interactive hit area
    const bg = this.add.rectangle(cx, cy, BTN_W, BTN_H, bgOut)
      .setStrokeStyle(1.5, borderColor, 0.55)
      .setInteractive({ useHandCursor: true });

    // Element sprites on each side
    const spriteL = this.add.sprite(cx - BTN_W / 2 + 24, cy, 'elements', element)
      .setDisplaySize(SPRITE_SIZE, SPRITE_SIZE);
    const spriteR = this.add.sprite(cx + BTN_W / 2 - 24, cy, 'elements', element)
      .setDisplaySize(SPRITE_SIZE, SPRITE_SIZE);
    const baseScale = spriteL.scaleX;

    // Label
    const lbl = this.add.text(cx, cy, label, {
      fontSize: '20px', fontStyle: 'bold', color: palette.offWhite,
    }).setOrigin(0.5);

    bg.on('pointerover', () => {
      bg.setFillStyle(bgHover);
      bg.setStrokeStyle(2, borderColor, 1);
      lbl.setColor(palette.white);
      this.tweens.add({ targets: [spriteL, spriteR], scaleX: baseScale * 1.25, scaleY: baseScale * 1.25, duration: 120, ease: 'Quad.Out' });
    });

    bg.on('pointerout', () => {
      bg.setFillStyle(bgOut);
      bg.setStrokeStyle(1.5, borderColor, 0.55);
      lbl.setColor(palette.offWhite);
      this.tweens.add({ targets: [spriteL, spriteR], scaleX: baseScale, scaleY: baseScale, duration: 120, ease: 'Quad.Out' });
    });

    bg.on('pointerdown', onClick);
  }
}
