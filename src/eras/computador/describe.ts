// Turns a computer era upgrade status into the texts its market card shows.
// The programs and RAM cards say how many programs would fit: Wirth's law.
import type { UpgradeStatus } from '../../core/engine';
import { formatPercent } from '../../core/format';
import type { GameState } from '../../core/state';
import { t } from '../../i18n';
import type { UpgradeTexts } from '../types';
import { COMPUTADOR_BALANCE as B } from './balance';
import { COMPUTADOR, computadorLogic } from './logic';

const programs = t.computador.programs;

/** The program installed at a level: the list, then new versions of it ("planilha 2.0"). */
export function programName(level: number): string {
  const name = programs[level % programs.length];
  return level < programs.length ? name : t.computador.version(name, Math.floor(level / programs.length) + 1);
}

/** "64 KB", "2 MB", "1 GB". */
export function formatKb(kb: number): string {
  if (kb >= 1024 * 1024) return `${Math.round(kb / 1024 / 1024)} GB`;
  if (kb >= 1024) return `${Math.round(kb / 1024)} MB`;
  return `${Math.round(kb)} KB`;
}

/** How many programs would be in memory with one more level of this upgrade. */
function fitAfter(state: GameState, id: string, level: number): string {
  const after = { ...state, levels: { ...state.levels, [id]: level + 1 } };
  return t.computador.fitShort(computadorLogic.computeStats(after, state.results).programs);
}

export function describeUpgrade(status: UpgradeStatus, state: GameState): UpgradeTexts {
  const id = status.def.id as keyof typeof t.upgrades;
  const name = t.upgrades[id]?.name ?? status.def.id;
  const { level } = status;
  let effect: string = t.market.complete;

  if (!status.maxed) {
    switch (status.def.id) {
      case COMPUTADOR.monitor:
        effect = t.upgrades[COMPUTADOR.monitor].effect;
        break;
      case COMPUTADOR.programs:
        effect = t.upgrades[COMPUTADOR.programs].effect(programName(level + 1), fitAfter(state, status.def.id, level));
        break;
      case COMPUTADOR.ram: {
        const kb = (l: number) => formatKb(B.ram.baseKb * 2 ** l);
        effect = t.upgrades[COMPUTADOR.ram].effect(kb(level), kb(level + 1), fitAfter(state, status.def.id, level));
        break;
      }
      case COMPUTADOR.os:
        effect = t.upgrades[COMPUTADOR.os].effect(t.computador.os[level + 1], B.os.maxPrograms[level + 1]);
        break;
      case COMPUTADOR.disk:
        effect = t.upgrades[COMPUTADOR.disk].effect(
          t.computador.diskNames[level],
          t.computador.diskNames[level + 1],
          formatPercent(B.disk.waitShare[level + 1]),
        );
        break;
      case COMPUTADOR.video:
        effect = t.upgrades[COMPUTADOR.video].effect;
        break;
    }
  }
  return { name, effect, requirement: null };
}
