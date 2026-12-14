// Turns a memory era upgrade status into the texts its market card shows.
// Cache, ways and prefetcher cards say what the average access time would
// become: the number the era is about.
import type { UpgradeStatus } from '../../core/engine';
import { formatDecimal, formatHz } from '../../core/format';
import type { GameState } from '../../core/state';
import { t } from '../../i18n';
import type { UpgradeTexts } from '../types';
import { CACHES, MEMORIA_BALANCE as B, type Cache } from './balance';
import { MEMORIA, memoriaLogic } from './logic';

/** "512 KB", "4 MB". */
export const formatKb = (kb: number) => (kb >= 1024 ? `${formatDecimal(kb / 1024, 1)} MB` : `${kb} KB`);
/** "64 → 128 KB" (the unit once when both sides share it), "512 KB → 1 MB". */
const sizeStep = (from: number, to: number) => {
  const [a, b] = [formatKb(from), formatKb(to)];
  const unit = (s: string) => s.split(' ')[1];
  return unit(a) === unit(b) ? `${a.split(' ')[0]} → ${b}` : `${a} → ${b}`;
};
/** "2,37". */
export const formatCycles = (cycles: number) => formatDecimal(cycles, 2);

const hz = (level: number) => formatHz(B.clock.baseHz * B.clock.growth ** level);
const cacheOf = (id: string) => CACHES.find((cache) => MEMORIA.cache(cache) === id);

/** The average access time with one more level of this upgrade. */
function averageAfter(state: GameState, id: string, level: number): string {
  const after = { ...state, levels: { ...state.levels, [id]: level + 1 } };
  return formatCycles(memoriaLogic.computeStats(after, state.results).averageCycles);
}

export function describeUpgrade(status: UpgradeStatus, state: GameState): UpgradeTexts {
  const id = status.def.id as keyof typeof t.upgrades;
  const name = t.upgrades[id]?.name ?? status.def.id;
  const { level } = status;
  let effect: string = t.market.complete;

  if (!status.maxed) {
    const cache: Cache | undefined = cacheOf(status.def.id);
    const average = () => averageAfter(state, status.def.id, level);
    if (cache) {
      const texts = t.upgrades[MEMORIA.cache(cache) as 'memoria.l1'];
      const sizes = B.caches[cache].sizesKb;
      effect = level === 0 ? texts.build(formatKb(sizes[0]), average()) : texts.effect(sizeStep(sizes[level - 1], sizes[level]), average());
    } else {
      switch (status.def.id) {
        case MEMORIA.controller:
          effect = t.upgrades[MEMORIA.controller].effect;
          break;
        case MEMORIA.clock:
          effect = t.upgrades[MEMORIA.clock].effect(hz(level), hz(level + 1));
          break;
        case MEMORIA.ways:
          effect = t.upgrades[MEMORIA.ways].effect(B.ways.counts[level], B.ways.counts[level + 1], average());
          break;
        case MEMORIA.prefetcher:
          effect = t.upgrades[MEMORIA.prefetcher].effect(t.upgrades[MEMORIA.prefetcher].levels[level + 1], average());
          break;
        case MEMORIA.channels:
          effect = t.upgrades[MEMORIA.channels].effect(B.channels.counts[level], B.channels.counts[level + 1]);
          break;
      }
    }
  }
  return { name, effect, requirement: null };
}
