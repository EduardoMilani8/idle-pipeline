// The raw materials era as the UI sees it: rules + theme + drawing + texts.
import { formatMass } from '../../core/format';
import { t } from '../../i18n';
import type { EraModule } from '../types';
import MateriaDatasheet from './MateriaDatasheet.svelte';
import MateriaDrawing from './MateriaDrawing.svelte';
import MiniMateria from './MiniMateria.svelte';
import { describeUpgrade } from './describe';
import { materiaLogic } from './logic';
import { MATERIA_LAYOUT } from './layout';
import type { MateriaStats } from './stats';
import { materiaTheme } from './theme';

const silicon = t.currency.silicon;

export const materiaEra: EraModule<MateriaStats> = {
  ...materiaLogic,
  number: 0,
  theme: materiaTheme,
  currency: {
    amount: (value) => formatMass(value),
    perSecond: (rate) => silicon.perSecond(formatMass(rate, { round: true })),
    toSpend: (value) => silicon.toSpend(formatMass(value)),
    costAria: (cost) => silicon.cost(formatMass(cost, { round: true })),
    short: (value) => formatMass(value, { round: true }),
    produced: silicon.produced,
  },
  // The extraction station (the sand pile and the shovel).
  clickTarget: {
    ...MATERIA_LAYOUT.extractionTarget,
    aria: (gain) => t.materia.clickAria(gain),
    hint: t.materia.hint,
    hintAt: MATERIA_LAYOUT.hintAt,
  },
  View: MateriaDrawing,
  MiniView: MiniMateria,
  Datasheet: MateriaDatasheet,
  describeUpgrade,
};
