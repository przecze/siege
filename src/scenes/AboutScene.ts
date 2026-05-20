import Phaser from 'phaser';
import { palette, col, text, btn, drawPanel, wireButton } from '../theme';

const CREDIT_SIZE = '13px';

function makeLink(
  scene: Phaser.Scene,
  x: number, y: number,
  label: string, url: string,
  origin: [number, number] = [0, 0],
): Phaser.GameObjects.Text {
  const t = scene.add.text(x, y, label, {
    fontSize: CREDIT_SIZE, color: palette.gold,
  }).setOrigin(...origin).setInteractive({ useHandCursor: true });
  t.on('pointerover', () => t.setStyle({ color: palette.steelLight }));
  t.on('pointerout',  () => t.setStyle({ color: palette.gold }));
  t.on('pointerdown', () => window.open(url, '_blank'));
  return t;
}

export class AboutScene extends Phaser.Scene {
  constructor() { super('about'); }

  create(): void {
    const { width, height } = this.sys.game.config as { width: number; height: number };
    const W = width as number;
    const H = height as number;

    this.add.rectangle(0, 0, W, H, col.navyDeep).setOrigin(0, 0);

    const panelW = W * 0.78;
    const panelH = H * 0.84;
    const panelX = (W - panelW) / 2;
    const panelY = (H - panelH) / 2;

    const panel = this.add.graphics();
    drawPanel(panel, panelX, panelY, panelW, panelH, 12);

    panel.lineStyle(2, col.gold, 0.6);
    panel.beginPath();
    panel.moveTo(panelX + 24, panelY + 54);
    panel.lineTo(panelX + panelW - 24, panelY + 54);
    panel.strokePath();

    this.add.text(W / 2, panelY + 18, 'About', { ...text.heading }).setOrigin(0.5, 0);

    let y = panelY + 70;
    const cx = W / 2;

    // Title
    this.add.text(cx, y, 'Siege (2026)', { ...text.subheading }).setOrigin(0.5, 0);
    y += 28;

    // Tagline — break before "by Beau"
    this.add.text(cx, y,
      'A browser reimplementation of the 2001 freeware game Siege!!!\nby Beau Langston (Fallen Angel Industries)',
      { fontSize: '15px', color: palette.offWhite, align: 'center', lineSpacing: 6 },
    ).setOrigin(0.5, 0);
    y += 52;

    // Siege 2001 screenshot
    const imgMaxW = panelW * 0.46;
    const imgMaxH = 120;
    const img = this.add.image(cx, y, 'siege2001').setOrigin(0.5, 0);
    const scale = Math.min(imgMaxW / img.width, imgMaxH / img.height, 1);
    img.setScale(scale);
    const imgH = img.height * scale;

    this.add.text(cx, y + imgH + 4, 'Siege!!! (2001)', {
      fontSize: '13px', color: palette.muted, align: 'center',
    }).setOrigin(0.5, 0);
    y += imgH + 14;

    // archive.org link
    makeLink(this, cx, y, 'More about the original game: archive.org', 'https://archive.org/details/seige', [0.5, 0]);
    y += 20;

    // Separator
    const sepGfx = this.add.graphics();
    sepGfx.lineStyle(1, col.gold, 0.25);
    sepGfx.beginPath();
    sepGfx.moveTo(panelX + 40, y);
    sepGfx.lineTo(panelX + panelW - 40, y);
    sepGfx.strokePath();
    y += 14;

    // Credits
    const labelStyle = { fontSize: CREDIT_SIZE, color: palette.muted, align: 'right' as const };
    const plainStyle = { fontSize: CREDIT_SIZE, color: palette.offWhite };

    // Phaser 3 — phaser.io
    this.add.text(cx - 10, y, 'Implemented using:', labelStyle).setOrigin(1, 0);
    makeLink(this, cx + 10, y, 'Phaser 3', 'https://phaser.io');
    y += 20;

    // Assets
    this.add.text(cx - 10, y, 'Unit Assets:', labelStyle).setOrigin(1, 0);
    makeLink(this, cx + 10, y, 'Tiny RPG Character Asset Pack v1.03', 'https://zerie.itch.io/tiny-rpg-character-asset-pack');
    y += 17;
    makeLink(this, cx + 10, y, 'by Zerie (itch.io)', 'https://zerie.itch.io/tiny-rpg-character-asset-pack')
      .setStyle({ fontSize: '11px', color: palette.gold });
    y += 22;

    // Developer
    this.add.text(cx - 10, y, 'Developed by:', labelStyle).setOrigin(1, 0);
    const devName = this.add.text(cx + 10, y, 'Jan Czechowski', plainStyle).setOrigin(0, 0);
    makeLink(this, cx + 10 + devName.width + 6, y, 'janczechowski.com', 'https://janczechowski.com');
    y += 20;

    y += 6;
    makeLink(this, cx, y, 'See source code on GitHub', 'https://github.com/przecze/siege', [0.5, 0]);
    y += 20;

    // Back button
    const backBtn = this.add.text(W / 2, panelY + panelH - 20, '← Back to Menu', {
      ...btn.ghost.style,
    }).setOrigin(0.5, 1).setInteractive({ useHandCursor: true });
    wireButton(backBtn, btn.ghost.hover, btn.ghost.out);
    backBtn.on('pointerdown', () => this.scene.start('menu'));
  }
}
