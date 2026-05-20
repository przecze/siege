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
    const { width, height } = this.sys.game.config as { width: number; height: number };

    this.add.rectangle(0, 0, width, height, col.navyDeep).setOrigin(0, 0);

    let entries: ChangelogEntry[] = [];
    try {
      const res = await fetch('/CHANGELOG.md');
      entries = parseChangelog(await res.text());
    } catch {
      entries = [{ version: '?', date: '', changes: ['Could not load changelog.'] }];
    }

    const latestVersion = entries[0]?.version ?? '?';

    const panelW = (width as number) * 0.78;
    const panelH = (height as number) * 0.84;
    const panelX = ((width as number) - panelW) / 2;
    const panelY = ((height as number) - panelH) / 2;

    const panel = this.add.graphics();
    drawPanel(panel, panelX, panelY, panelW, panelH, 12);

    panel.lineStyle(2, col.gold, 0.7);
    panel.beginPath();
    panel.moveTo(panelX + 24, panelY + 58);
    panel.lineTo(panelX + panelW - 24, panelY + 58);
    panel.strokePath();

    this.add.text((width as number) / 2, panelY + 20, "What's New", {
      ...text.heading,
    }).setOrigin(0.5, 0);

    this.add.text((width as number) / 2, panelY + 63, `Version ${latestVersion}`, {
      ...text.dim,
    }).setOrigin(0.5, 0);

    let y = panelY + 86;
    const contentX = panelX + 28;
    const contentW = panelW - 56;

    for (const entry of entries) {
      const header = entry.date ? `v${entry.version}  ·  ${entry.date}` : `v${entry.version}`;
      this.add.text(contentX, y, header, { ...text.subheading });
      y += 26;
      for (const change of entry.changes) {
        this.add.text(contentX + 10, y, `• ${change}`, {
          ...text.small,
          color: palette.offWhite,
          wordWrap: { width: contentW - 20 },
        });
        y += 22;
      }
      y += 12;
    }

    const backBtn = this.add.text((width as number) / 2, panelY + panelH - 22, '← Back to Menu', {
      ...btn.ghost.style,
    }).setOrigin(0.5, 1).setInteractive();
    wireButton(backBtn, btn.ghost.hover, btn.ghost.out);
    backBtn.on('pointerdown', () => this.scene.start('menu'));
  }
}
