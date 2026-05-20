import Phaser from 'phaser';
import { BaseTutorialScene } from '../tutorial/BaseTutorialScene';
import { buildRichContainer, drawPatternDiagram, highlightRect, showGoodJobSplash, UNIT_SLOTS } from '../tutorial/tutorialUtils';
import { palette } from '../theme';

const UNIT_ORDER = ['soldier', 'archer', 'lancer'] as const;

export class Tutorial5MultiScene extends BaseTutorialScene {
  private deployed = false;
  private walkOffCount = 0;
  private directSpawn = false;
  private currentStep = -1;

  private slotBorders: Phaser.GameObjects.Graphics[] = [];
  private slotHints: Phaser.GameObjects.Container[] = [];
  private stepContainers: Phaser.GameObjects.Container[] = [];

  constructor() { super('tutorial-5'); }

  create(): void {
    this.createGrid((unit) => this.onUnitReleased(unit));
    this.ensureResources();
    this.breakAccidentalMatches();
    this.slideInGrid();
    this.createKeyboard();
    this.addSkipButton();
    this.addNextButton('Next →', 'tutorial-6');

    const unitPatterns: { unit: string; pattern: string[][] }[] = this.cache.json.get('unitPatterns');
    const { panelX, panelW, gridY, gridX, displayH, cellPx } = this.layout;

    this.addPanelTitle('Build all three:');

    UNIT_SLOTS.forEach(({ unit, startCol, patternRows }, i) => {
      const bx = gridX + startCol * cellPx;
      const by = gridY + (5 - patternRows) * cellPx;
      const bw = 2 * cellPx;
      const bh = patternRows * cellPx;

      const borderGfx = highlightRect(this, bx, by, bw, bh, i * 150);
      borderGfx.setVisible(false);
      this.slotBorders.push(borderGfx);

      const hintY = gridY + displayH + 6;
      const slotCenterX = bx + bw / 2;
      const hintContainer = this.add.container(0, 0);

      const label = this.add.text(slotCenterX, hintY, unit.charAt(0).toUpperCase() + unit.slice(1), {
        fontSize: '10px', color: palette.gold, fontStyle: 'bold',
      }).setOrigin(0.5, 0);
      hintContainer.add(label);

      const pd = unitPatterns.find(p => p.unit === unit)!;
      const tileSize = 12;
      const diagramW = pd.pattern[0].length * (tileSize + 2) - 2;
      const diagramX = slotCenterX - diagramW / 2;
      const diagram = drawPatternDiagram(this, diagramX, hintY + 14, pd.pattern, tileSize);
      hintContainer.add(diagram);

      hintContainer.setVisible(false);
      this.slotHints.push(hintContainer);
    });

    const instrY = this.panelContentY + 30;
    const positions = ['position 1', 'position 3', 'position 5'];

    UNIT_SLOTS.forEach(({ unit }, i) => {
      const pd = unitPatterns.find((p: { unit: string }) => p.unit === unit)!;
      const tileParts = (pd.pattern as string[][]).flatMap((row, ri) => [
        ...(ri > 0 ? [{ newline: true as const }] : []),
        ...row.map(t => ({ tile: t })),
      ]);
      const unitLabel = unit.charAt(0).toUpperCase() + unit.slice(1);
      const c = buildRichContainer(this, panelX, instrY, [
        { text: `Craft ${/^[aeiou]/i.test(unit) ? 'an' : 'a'} ` },
        { text: unitLabel, color: palette.gold, bold: true },
        { newline: true },
        ...tileParts,
        { text: `at ${positions[i]}` },
      ], panelW, true);
      this.stepContainers.push(c);
    });

    const doneContainer = buildRichContainer(this, panelX, instrY, [
      { text: 'Good job!', color: palette.playerGreen, bold: true },
      { newline: true },
      { text: 'Press' }, { key: 'R' }, { text: 'to release' },
      { newline: true },
      { text: 'all 3 units at once!' },
    ], panelW, true);
    this.stepContainers.push(doneContainer);

    this.enableTouchInput();
    this.applyStep(0);
  }

  private ensureResources(): void {
    const required = { steel: 3, wood: 2, fire: 3 };
    const images = ['wood', 'steel', 'magic', 'fire'] as const;
    const g = this.grid;
    let attempts = 0;
    while (attempts < 500) {
      const counts: Record<string, number> = { steel: 0, wood: 0, fire: 0 };
      for (let row = 0; row < g.rows; row++)
        for (let col = 0; col < g.cols; col++) {
          const c = g.grid[row][col].color;
          if (c in counts) counts[c]++;
        }
      const ok = (Object.keys(required) as (keyof typeof required)[]).every(k => counts[k] >= required[k]);
      if (ok && g.patternMatcher.matchPatterns().length === 0) break;
      for (let row = 0; row < g.rows; row++)
        for (let col = 0; col < g.cols; col++) {
          const key = Phaser.Math.RND.pick([...images]);
          g.grid[row][col].setTexture('elements', key);
          g.grid[row][col].color = key;
        }
      attempts++;
    }
  }

  private breakAccidentalMatches(): void {
    const g = this.grid;
    UNIT_SLOTS.forEach(({ startCol, tiles: [mat1, mat2] }) => {
      if (g.grid[4][startCol].color === mat1) g.setTile(4, startCol, 'magic');
      if (g.grid[3][startCol].color === mat2) g.setTile(3, startCol, 'magic');
    });
  }

  private applyStep(step: number): void {
    if (step === this.currentStep) return;
    this.currentStep = step;

    this.slotBorders.forEach((b, i) => b.setVisible(i === step && step < 3));
    this.slotHints.forEach((h, i) => h.setVisible(i === step && step < 3));
    this.stepContainers.forEach((c, i) => c.setVisible(i === step));
  }

  private onUnitReleased(unit: string): void {
    if (!this.deployed || this.directSpawn) return;
    this.walkOffCount++;
    this.spawnUnitWalkOff(unit, () => {
      if (this.walkOffCount >= 3) {
        this.time.delayedCall(400, () => this.scene.start('tutorial-6'));
      }
    });
  }

  update(): void {
    if (this.deployed) return;
    const actions = this.controller.getActions();
    if (actions.moveCursor) this.grid.moveCursor(actions.moveCursor.dx, actions.moveCursor.dy);
    if (actions.confirmSwap) this.grid.swapBlocks();

    const matches = this.grid.patternMatcher.matchPatterns();
    const matchedUnits = new Set(matches.map((m: { unit: string }) => m.unit));

    const rawStep = UNIT_ORDER.findIndex(u => !matchedUnits.has(u));
    const step = rawStep === -1 ? 3 : rawStep;
    this.applyStep(step);

    if (actions.sendTroops && step === 3) {
      this.deployed = true;
      this.directSpawn = true;
      showGoodJobSplash(this);
      const { gridY, displayH } = this.layout;
      const yOffsets = [0.2, 0.5, 0.8];
      let doneCount = 0;
      UNIT_ORDER.forEach((unit, i) => {
        this.spawnUnitWalkOff(unit, () => {
          doneCount++;
          if (doneCount >= 3) this.time.delayedCall(400, () => this.scene.start('tutorial-6'));
        }, false, 1400, gridY + displayH * yOffsets[i]);
      });
      this.grid.resetGrid();
    }
  }
}
