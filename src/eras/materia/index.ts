// The raw materials era as the UI sees it: rules + theme + drawing + texts.
import { formatDecimal, formatMass } from '../../core/format';
import { t } from '../../i18n';
import type { EraModule } from '../types';
import MateriaDatasheet from './MateriaDatasheet.svelte';
import MateriaDrawing from './MateriaDrawing.svelte';
import MiniMateria from './MiniMateria.svelte';
import { waferInFab } from '../pieces';
import WaferPreview from './WaferPreview.svelte';
import { describeUpgrade, formatPurity } from './describe';
import { materiaLogic } from './logic';
import { MATERIA_LAYOUT } from './layout';
import type { MateriaStats } from './stats';
import { materiaTheme } from './theme';

const silicon = t.currency.silicon;
const wafer = t.transition.materia;

export const materiaEra: EraModule<MateriaStats> = {
  ...materiaLogic,
  number: 0,
  name: t.materia.eraName,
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
  // "Primeiro wafer": the wafer, frozen, goes to the processor as a bonus.
  transitionView: {
    name: wafer.name,
    effect: wafer.effect,
    body: wafer.body,
    piece: (stats) => [wafer.wafer(stats.waferMm), wafer.purity(formatPurity(stats.nines), stats.nines)],
    bonus: (stats) => {
      const effect = waferInFab({ nines: stats.nines, waferMm: stats.waferMm });
      return effect.defects === 1 && effect.copies === 1
        ? wafer.minimum
        : wafer.inFab(formatDecimal(effect.defects), formatDecimal(effect.copies));
    },
    later: wafer.later,
    confirm: wafer.confirm,
    eraName: t.materia.eraName,
    coverLabel: t.transition.notebook,
    Preview: WaferPreview,
  },
};
