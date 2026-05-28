import Phaser from 'phaser';
import { palette, col, text, btn, drawPanel, wireButton } from '../theme';

interface ChangelogEntry { version: string; date: string; changes: string[] }

function parseChangelog(md: string): ChangelogEntry[] {
  const entries: ChangelogEntry[] = [];
  let current: ChangelogEntry | null = null;
  for (const raw of md.split('\n')) {
    const line = raw.trim();
    const header = line.match(/^##\s+\[([^\]]+)\](?:\s*-\s*(.+))?/);
    if (header) {
      if (current) entries.push(current);
      current = { version: header[1], date: (header[2] ?? '').trim(), changes: [] };
      continue;
    }
    if (current && line.startsWith('- ')) current.changes.push(line.slice(2));
  }
  if (current) entries.push(current);
  return entries;
}

export class ChangelogViewScene extends Phaser.Scene {
  constructor() { super('changelog-view'); }

  async create(): Promise<void> {
    const W = this.scale.width;
    const H = this.scale.height;

    this.add.rectangle(0, 0, W, H, col.navyDeep).setOrigin(0, 0);

    let entries: ChangelogEntry[] = [];
    try {
      const res = await fetch('/CHANGELOG.md');
      entries = parseChangelog(await res.text());
    } catch {
      entries = [{ version: '?', date: '', changes: ['Could not load changelog.'] }];
    }

    const latestVersion = entries[0]?.version ?? '?';

    const panelW = W * 0.92;
    const panelH = H * 0.88;
    const panelX = (W - panelW) / 2;
    const panelY = (H - panelH) / 2;

    const panel = this.add.graphics();
    drawPanel(panel, panelX, panelY, panelW, panelH, 12);

    panel.lineStyle(2, col.gold, 0.7);
    panel.beginPath();
    panel.moveTo(panelX + 24, panelY + 58);
    panel.lineTo(panelX + panelW - 24, panelY + 58);
    panel.strokePath();

    this.add.text(W / 2, panelY + 20, "What's New", {
      ...text.heading,
    }).setOrigin(0.5, 0);

    this.add.text(W / 2, panelY + 63, `Version ${latestVersion}`, {
      ...text.dim,
    }).setOrigin(0.5, 0);

    const contentX = panelX + 28;
    const contentW = panelW - 56;
    const backBtnY = panelY + panelH - 22;
    const scrollAreaTop = panelY + 86;
    const scrollAreaH = backBtnY - 16 - scrollAreaTop;

    // Render all entries into a container, then mask to the scroll area
    const container = this.add.container(0, 0);
    let y = 0;

    for (const entry of entries) {
      const header = entry.date ? `v${entry.version}  ·  ${entry.date}` : `v${entry.version}`;
      container.add(this.add.text(contentX, scrollAreaTop + y, header, { ...text.subheading }));
      y += 26;
      for (const change of entry.changes) {
        const t = this.add.text(contentX + 10, scrollAreaTop + y, `• ${change}`, {
          ...text.small,
          color: palette.offWhite,
          wordWrap: { width: contentW - 20 },
        });
        container.add(t);
        y += t.height + 4;
      }
      y += 12;
    }

    const totalH = y;

    // Clipping mask so content doesn't bleed into header/footer
    const maskShape = this.make.graphics({ x: 0, y: 0 });
    maskShape.fillRect(panelX, scrollAreaTop, panelW, scrollAreaH);
    container.setMask(maskShape.createGeometryMask());

    // Scroll via wheel or touch drag
    let offsetY = 0;
    const maxScroll = Math.max(0, totalH - scrollAreaH);

    const applyScroll = (delta: number) => {
      offsetY = Phaser.Math.Clamp(offsetY + delta, 0, maxScroll);
      container.setY(-offsetY);
    };

    if (maxScroll > 0) {
      this.input.on('wheel', (_p: unknown, _go: unknown, _dx: unknown, dy: number) => applyScroll(dy * 0.5));

      let touchStartY = 0;
      this.input.on('pointerdown', (p: Phaser.Input.Pointer) => { touchStartY = p.y; });
      this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
        if (p.isDown) applyScroll(touchStartY - p.y);
        touchStartY = p.y;
      });
    }

    const backBtn = this.add.text(W / 2, backBtnY, '← Back to Menu', {
      ...btn.ghost.style,
    }).setOrigin(0.5, 1).setInteractive();
    wireButton(backBtn, btn.ghost.hover, btn.ghost.out);
    backBtn.on('pointerdown', () => this.scene.start('menu'));
  }
}
