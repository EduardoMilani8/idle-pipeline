// How the worlds' numbers and rules read on screen.
import { formatDecimal, formatPercent } from '../core/format';
import type { GameState } from '../core/state';
import { t } from '../i18n';
import { LAB, type LabId } from './balance';
import { labLevel } from './logic';
import { worldOf, type World } from './worlds';

const w = t.worlds;
const times = (factor: number) => formatDecimal(factor, factor < 0.1 ? 2 : 1);

/** "1,3 s", "12,5 min". */
export function formatLight(seconds: number): string {
  return seconds < 60 ? w.seconds(formatDecimal(seconds, 1)) : w.minutes(formatDecimal(seconds / 60, seconds < 1000 ? 1 : 0));
}

/** "3 dias", "7 meses", "5,5 anos". */
export function formatTravel(days: number): string {
  if (days < 60) return w.days(days);
  if (days < 700) return w.months(Math.round(days / 30));
  return w.years(formatDecimal(days / 365, 1));
}

/** The world's facts, as label and value. The Earth is the reference. */
export function worldFacts(world: World): { label: string; value: string }[] {
  const { facts } = world;
  const earth = world.id === 'terra';
  return [
    { label: w.facts.gravity, value: earth ? '9,8 m/s²' : w.ofEarth(formatPercent(facts.gravity)) },
    { label: w.facts.sunlight, value: earth ? '1.361 W/m²' : w.ofEarth(formatPercent(facts.sunlight)) },
    { label: w.facts.temperature, value: `${facts.celsius < 0 ? '−' : ''}${Math.abs(facts.celsius)} °C` },
    ...(earth ? [] : [{ label: w.facts.light, value: formatLight(facts.lightSeconds) }, { label: w.facts.travel, value: formatTravel(facts.travelDays) }]),
  ];
}

function upgradeName(id: string): string {
  return (t.upgrades as Record<string, { name: string }>)[id]?.name ?? id;
}

/** What changes on a world: its prices, then its light and dark. */
export function worldRules(world: World): string[] {
  const prices = Object.entries(world.costs).map(([id, factor]) => w.costs(upgradeName(id), times(factor), w.notes[world.id]?.[id] ?? ''));
  const cycle = world.cycle && w.cycle[world.id];
  return cycle ? [...prices, w.production(cycle.light, times(world.cycle!.light)), w.production(cycle.dark, times(world.cycle!.dark))] : prices;
}

/** The line on a market card whose price is different here, or undefined. */
export function cardNote(planet: string, upgradeId: string): string | undefined {
  const world = worldOf(planet);
  const factor = world.costs[upgradeId];
  return factor ? w.cardNote(w.names[world.id], times(factor), w.notes[world.id]?.[upgradeId] ?? '') : undefined;
}

/** What a Laboratory item does now and with one more level. */
export function labEffect(state: GameState, id: LabId): string {
  const level = labLevel(state, id);
  const { values } = LAB[id];
  const [now, next] = [values[level], values[level + 1] as number | undefined];
  switch (id) {
    case 'nobreak':
      return w.lab.nobreak(w.lab.hours(now), next === undefined ? null : w.lab.hours(next));
    case 'projetos':
      return w.lab.projetos(level > 0);
    case 'ferramentas':
      return w.lab.ferramentas(times(now), next === undefined ? null : times(next));
    case 'comprador':
      return w.lab.comprador(now === 0 ? null : w.lab.seconds(now), next === undefined ? null : w.lab.seconds(next));
    case 'antenas':
      return w.lab.antenas(formatPercent(now), next === undefined ? null : formatPercent(next));
  }
}
