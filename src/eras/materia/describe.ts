// Turns a raw materials era upgrade status into the texts its market card shows.
import type { UpgradeStatus } from '../../core/engine';
import { formatMass } from '../../core/format';
import type { GameState } from '../../core/state';
import { t } from '../../i18n';
import type { UpgradeTexts } from '../types';
import { MATERIA_BALANCE as B, STATIONS } from './balance';
import { MATERIA, stationCapacity } from './logic';

/** "99,9999999%" for 9 nines; "99%" for 2. */
export function formatPurity(nines: number): string {
  return nines <= 2 ? '99%' : `99,${'9'.repeat(nines - 2)}%`;
}

const rate = (gramsPerSecond: number) => t.materia.rate(formatMass(gramsPerSecond, { round: true }));

const stationOf = (id: string) => STATIONS.find((station) => MATERIA.station(station) === id);

/** The card texts. Capacities are the real ones now (with the purity and diameter effects). */
export function describeUpgrade(status: UpgradeStatus, state: GameState): UpgradeTexts {
  const id = status.def.id as keyof typeof t.upgrades;
  const name = t.upgrades[id]?.name ?? status.def.id;
  const { level } = status;
  let effect: string = t.market.complete;
  let requirement: string | null = null;

  if (!status.maxed) {
    const station = stationOf(status.def.id);
    if (status.def.id === MATERIA.conveyor) effect = t.upgrades['materia.esteira'].effect;
    else if (station) {
      const now = stationCapacity(state, station);
      effect = t.upgrades[MATERIA.station(station) as 'materia.extracao'].effect(rate(now), rate(now * B.stations[station].capacityGrowth));
    }
    else if (status.def.id === MATERIA.purity) {
      const from = B.purity.startNines + level;
      effect = t.upgrades['materia.pureza'].effect(from, from + 1);
    } else if (status.def.id === MATERIA.diameter) {
      effect = t.upgrades['materia.diametro'].effect(B.diameter.mm[level], B.diameter.mm[level + 1]);
      if (!status.available) requirement = t.upgrades['materia.diametro'].requirement(B.diameter.crystalLevelNeeded[level]);
    }
  }
  return { name, effect, requirement };
}
