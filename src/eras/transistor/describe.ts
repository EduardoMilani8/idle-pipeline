// Turns a transistor era upgrade status into the texts its market card shows.
import type { UpgradeStatus } from '../../core/engine';
import { formatDecimal, formatNumber } from '../../core/format';
import type { GameState } from '../../core/state';
import { t } from '../../i18n';
import type { UpgradeTexts } from '../types';
import { MASKS, TRANSISTOR_BALANCE as B } from './balance';
import { maskValue, TRANSISTOR, transistorLogic } from './logic';

/** "1,5" µm, "100.000" (clean room class). */
export const formatMicrons = (um: number) => formatDecimal(um, 1);
export const formatClass = (cls: number) => cls.toLocaleString('pt-BR');

const exposures = (level: number) => formatNumber(B.lamp.baseExposures * B.lamp.growth ** level, { round: true });

/** The card texts. The mask card says when the next circuit would not pay off yet. */
export function describeUpgrade(status: UpgradeStatus, state: GameState): UpgradeTexts {
  const id = status.def.id as keyof typeof t.upgrades;
  const name = t.upgrades[id]?.name ?? status.def.id;
  const { level } = status;
  let effect: string = t.market.complete;

  if (!status.maxed) {
    switch (status.def.id) {
      case TRANSISTOR.shutter:
        effect = t.upgrades[TRANSISTOR.shutter].effect;
        break;
      case TRANSISTOR.lamp:
        effect = t.upgrades[TRANSISTOR.lamp].effect(exposures(level), exposures(level + 1));
        break;
      case TRANSISTOR.mask: {
        const next = MASKS[level + 1];
        const stats = transistorLogic.computeStats(state, state.results);
        const circuit = t.transistor.circuit[next.id];
        const pays = maskValue(next.transistors, stats.defectsPerTransistor) > maskValue(stats.maskTransistors, stats.defectsPerTransistor);
        effect = pays
          ? t.upgrades[TRANSISTOR.mask].effect(circuit, String(next.transistors))
          : t.upgrades[TRANSISTOR.mask].notYet(circuit);
        break;
      }
      case TRANSISTOR.cleanroom:
        effect = t.upgrades[TRANSISTOR.cleanroom].effect(formatClass(B.cleanroom.classes[level]), formatClass(B.cleanroom.classes[level + 1]));
        break;
      case TRANSISTOR.lens:
        effect = t.upgrades[TRANSISTOR.lens].effect(
          formatMicrons(B.lens.featureUm[level]),
          formatMicrons(B.lens.featureUm[level + 1]),
          B.lens.year[level + 1],
        );
        break;
    }
  }
  return { name, effect, requirement: null };
}
