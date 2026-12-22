// The orbit era as the UI sees it: rules + theme + drawing + texts.
import { D, type DecimalSource } from '../../core/decimal';
import { formatMass } from '../../core/format';
import { getLevel } from '../../core/state';
import { t } from '../../i18n';
import type { EraModule } from '../types';
import DepartureTeaser from './DepartureTeaser.svelte';
import { describeUpgrade } from './describe';
import { ORBITA_LAYOUT } from './layout';
import { ORBITA, orbitaLogic } from './logic';
import MiniOrbita from './MiniOrbita.svelte';
import OrbitaDatasheet from './OrbitaDatasheet.svelte';
import OrbitaDrawing from './OrbitaDrawing.svelte';
import type { OrbitaStats } from './stats';
import { orbitaTheme } from './theme';

const cargo = t.currency.cargo;
/** The currency counts kilos. */
const mass = (kilos: DecimalSource, round = false) => formatMass(D(kilos).mul(1000), { round });

export const orbitaEra: EraModule<OrbitaStats> = {
  ...orbitaLogic,
  number: 11,
  name: t.orbita.eraName,
  theme: orbitaTheme,
  currency: {
    amount: (value) => mass(value),
    perSecond: (rate) => cargo.perSecond(mass(rate, true)),
    toSpend: (value) => cargo.toSpend(mass(value)),
    costAria: (cost) => cargo.cost(mass(cost, true)),
    short: (value) => mass(value, true),
    produced: cargo.produced,
  },
  // "Tu és o foguete": the launch pad.
  clickTarget: {
    ...ORBITA_LAYOUT.clickTarget,
    aria: (gain) => t.orbita.clickAria(gain),
    hint: t.orbita.hint,
    hintAt: ORBITA_LAYOUT.hintAt,
  },
  View: OrbitaDrawing,
  MiniView: MiniOrbita,
  Datasheet: OrbitaDatasheet,
  describeUpgrade,
  // The "?" card with the first ship on the Moon, then "Em breve: Partida".
  teaser: {
    isTeased: (state) => getLevel(state, ORBITA.destination) >= 2,
    name: t.teaser.name,
    effect: t.orbita.teaser.effect,
    aria: t.teaser.aria,
    title: t.orbita.teaser.title,
    body: t.orbita.teaser.body,
    Preview: DepartureTeaser,
  },
};
