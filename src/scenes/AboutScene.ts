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
    const W = this.scale.width;
    const H = this.scale.height;
    const compact = H < 600;

    this.add.rectangle(0, 0, W, H, col.navyDeep).setOrigin(0, 0);

    const panelW = W * 0.92;
    const panelH = H * 0.88;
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

    let y = panelY + 66;
    const cx = W / 2;
    const sp = compact ? 0.75 : 1;

    // Title
    this.add.text(cx, y, 'Siege (2026)', { ...text.subheading }).setOrigin(0.5, 0);
    y += 24 * sp;

    // Tagline
    this.add.text(cx, y,
      'A browser reimplementation of the 2001 freeware game Siege!!!\nby Beau Langston (Fallen Angel Industries)',
      { fontSize: compact ? '13px' : '15px', color: palette.offWhite, align: 'center',
        lineSpacing: 4, wordWrap: { width: panelW - 32 } },
    ).setOrigin(0.5, 0);
    y += compact ? 38 : 50;

    // Siege 2001 screenshot — skip on very compact screens to save space
    if (!compact) {
      const imgMaxW = panelW * 0.46;
      const imgMaxH = 110;
      const img = this.add.image(cx, y, 'siege2001').setOrigin(0.5, 0);
      const imgScale = Math.min(imgMaxW / img.width, imgMaxH / img.height, 1);
      img.setScale(imgScale);
      const imgH = img.height * imgScale;
      this.add.text(cx, y + imgH + 4, 'Siege!!! (2001)', {
        fontSize: '13px', color: palette.muted, align: 'center',
      }).setOrigin(0.5, 0);
      y += imgH + 18;
    }

    // archive.org link
    makeLink(this, cx, y, 'More about the original game: archive.org', 'https://archive.org/details/seige', [0.5, 0]);
    y += 18 * sp;

    // Separator
    const sepGfx = this.add.graphics();
    sepGfx.lineStyle(1, col.gold, 0.25);
    sepGfx.beginPath();
    sepGfx.moveTo(panelX + 40, y);
    sepGfx.lineTo(panelX + panelW - 40, y);
    sepGfx.strokePath();
    y += 12 * sp;

    // Credits
    const creditSize = compact ? '12px' : CREDIT_SIZE;
    const labelStyle = { fontSize: creditSize, color: palette.muted, align: 'right' as const };
    const plainStyle = { fontSize: creditSize, color: palette.offWhite };
    const lineH = compact ? 17 : 20;

    // Phaser 3
    this.add.text(cx - 10, y, 'Implemented using:', labelStyle).setOrigin(1, 0);
    makeLink(this, cx + 10, y, 'Phaser 3', 'https://phaser.io');
    y += lineH;

    // Assets
    this.add.text(cx - 10, y, 'Unit Assets:', labelStyle).setOrigin(1, 0);
    if (compact) {
      makeLink(this, cx + 10, y, 'Tiny RPG Asset Pack by Zerie', 'https://zerie.itch.io/tiny-rpg-character-asset-pack');
      y += lineH;
    } else {
      makeLink(this, cx + 10, y, 'Tiny RPG Character Asset Pack v1.03', 'https://zerie.itch.io/tiny-rpg-character-asset-pack');
      y += 17;
      makeLink(this, cx + 10, y, 'by Zerie (itch.io)', 'https://zerie.itch.io/tiny-rpg-character-asset-pack')
        .setStyle({ fontSize: '11px', color: palette.gold });
      y += 22;
    }

    // Developer
    this.add.text(cx - 10, y, 'Developed by:', labelStyle).setOrigin(1, 0);
    const devName = this.add.text(cx + 10, y, 'Jan Czechowski', plainStyle).setOrigin(0, 0);
    makeLink(this, cx + 10 + devName.width + 6, y, 'janczechowski.com', 'https://janczechowski.com');
    y += lineH;

    y += compact ? 4 : 6;
    makeLink(this, cx, y, 'See source code on GitHub', 'https://github.com/przecze/siege', [0.5, 0]);

    // Back button
    const backBtn = this.add.text(W / 2, panelY + panelH - 20, '← Back to Menu', {
      ...btn.ghost.style,
    }).setOrigin(0.5, 1).setInteractive({ useHandCursor: true });
    wireButton(backBtn, btn.ghost.hover, btn.ghost.out);
    backBtn.on('pointerdown', () => this.scene.start('menu'));
  }
}
