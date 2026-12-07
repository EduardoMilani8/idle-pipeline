// Turns a Phase 1 upgrade status into the texts its market card shows.
import type { UpgradeStatus } from '../../core/engine';
import { formatHz } from '../../core/format';
import { t } from '../../i18n';
import { PHASE1_BALANCE as B } from './balance';
import { CPU } from './logic';

export interface UpgradeTexts {
  name: string;
  /** One-line effect of the NEXT level ("1,6 Hz → 2,6 Hz"), or "completo". */
  effect: string;
  /** Why it is locked, when it is. */
  requirement: string | null;
}

const multiplier = (value: number) => String(value).replace('.', ',');

function nextEffect(id: string, level: number): string {
  const next = level + 1;
  switch (id) {
    case CPU.oscillator:
      return t.upgrades[CPU.oscillator].effect(formatHz(B.oscillator.baseHz));
    case CPU.clock: {
      const hz = (lvl: number) => B.oscillator.baseHz * B.clock.hzMultiplier ** lvl;
      return t.upgrades[CPU.clock].effect(formatHz(hz(level)), formatHz(hz(next)));
    }
    case CPU.registers:
      return t.upgrades[CPU.registers].effect(B.registers.counts[level], B.registers.counts[next]);
    case CPU.width:
      return t.upgrades[CPU.width].effect(B.width.bits[level], B.width.bits[next]);
    case CPU.pipeline:
      return t.upgrades[CPU.pipeline].effect(t.chip.stages[B.pipeline.stages[next] - 1]);
    case CPU.predictor:
      return t.upgrades[CPU.predictor].effect(multiplier(B.predictor.ipcMultiplier[next]));
    case CPU.superscalar:
      return t.upgrades[CPU.superscalar].effect(B.superscalar.issueWidth[next]);
    default:
      return '';
  }
}

export function describeUpgrade(status: UpgradeStatus): UpgradeTexts {
  const id = status.def.id as keyof typeof t.upgrades;
  const texts = t.upgrades[id];
  return {
    name: texts?.name ?? status.def.id,
    effect: status.maxed ? t.market.complete : nextEffect(status.def.id, status.level),
    requirement: !status.available && texts && 'requirement' in texts ? texts.requirement : null,
  };
}
