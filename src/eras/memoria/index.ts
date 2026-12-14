// The memory era as the UI sees it: rules + theme + drawing + texts.
import { formatUnit } from '../../core/format';
import { t } from '../../i18n';
import type { EraModule } from '../types';
import { getLevel } from '../../core/state';
import ComputerTeaser from './ComputerTeaser.svelte';
import { describeUpgrade } from './describe';
import { MEMORIA_LAYOUT } from './layout';
import { MEMORIA, memoriaLogic } from './logic';
import MemoriaDatasheet from './MemoriaDatasheet.svelte';
import MemoriaDrawing from './MemoriaDrawing.svelte';
import MiniMemoria from './MiniMemoria.svelte';
import type { MemoriaStats } from './stats';
import { memoriaTheme } from './theme';

const bytes = t.currency.bytes;

export const memoriaEra: EraModule<MemoriaStats> = {
  ...memoriaLogic,
  number: 3,
  theme: memoriaTheme,
  currency: {
    amount: (value) => formatUnit(value, 'B'),
    perSecond: (rate) => bytes.perSecond(formatUnit(rate, 'B', { round: true })),
    toSpend: (value) => bytes.toSpend(formatUnit(value, 'B')),
    costAria: (cost) => bytes.cost(formatUnit(cost, 'B', { round: true })),
    short: (value) => formatUnit(value, 'B', { round: true }),
    produced: bytes.produced,
  },
  // "Tu és o barramento": click the RAM to carry a word to the CPU.
  clickTarget: {
    ...MEMORIA_LAYOUT.clickTarget,
    aria: (gain) => t.memoria.clickAria(gain),
    hint: t.memoria.hint,
    hintAt: MEMORIA_LAYOUT.hintAt,
  },
  View: MemoriaDrawing,
  MiniView: MiniMemoria,
  Datasheet: MemoriaDatasheet,
  describeUpgrade,
  // Era 4 is not built yet: the "?" card once the L3 is cut, then "Em breve: Computador".
  teaser: {
    isTeased: (state) => getLevel(state, MEMORIA.cache('l3')) > 0,
    name: t.teaser.name,
    effect: t.memoria.teaser.effect,
    aria: t.teaser.aria,
    title: t.memoria.teaser.title,
    body: t.memoria.teaser.body,
    Preview: ComputerTeaser,
  },
};
