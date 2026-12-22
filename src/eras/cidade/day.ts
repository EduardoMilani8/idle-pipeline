// A day in the city, hour by hour: how much it draws, how much the plants
// give, and what the batteries move from dawn to the evening peak. Pure
// functions, no DOM; used by the rules, the drawing and the tests.
import { CIDADE_BALANCE } from './balance';

export interface Hour {
  /** MW drawn if everything were on. */
  demand: number;
  /** MW served by the plants and by the batteries. */
  plants: number;
  battery: number;
  /** Share of this hour's demand left in the dark, 0 … 1. */
  dark: number;
  /** Battery charge at the end of the hour, 0 … 1. */
  charge: number;
}

const mean = (list: readonly number[]) => list.reduce((a, b) => a + b, 0) / list.length;

/** The day's shape with an average of 1, flattened by the smart grid (flex 0 … 1). */
export function shapeOf(flex: number, shape: readonly number[] = CIDADE_BALANCE.dayShape): number[] {
  const average = mean(shape);
  return shape.map((value) => 1 + (value / average - 1) * (1 - flex));
}

export interface DayInput {
  /** Average demand of the city, MW. */
  averageMw: number;
  flex: number;
  plantsMw: number;
  /** Battery capacity, MWh, and the share that survives charging. */
  storageMwh: number;
  efficiency: number;
}

/**
 * Runs two days in a row and keeps the second, so the batteries start with
 * what was left from the day before.
 */
export function runDay({ averageMw, flex, plantsMw, storageMwh, efficiency }: DayInput): Hour[] {
  const demand = shapeOf(flex).map((share) => share * averageMw);
  let charge = 0;
  let hours: Hour[] = [];
  for (let day = 0; day < 2; day++) {
    hours = demand.map((mw) => {
      const spare = plantsMw - mw;
      let battery = 0;
      if (spare >= 0) charge = Math.min(storageMwh, charge + spare * efficiency);
      else {
        battery = Math.min(charge, -spare);
        charge -= battery;
      }
      const plants = Math.min(mw, plantsMw);
      const dark = Math.max(0, 1 - (plants + battery) / mw);
      return { demand: mw, plants, battery, dark: dark < 1e-9 ? 0 : dark, charge: storageMwh > 0 ? charge / storageMwh : 0 };
    });
  }
  return hours;
}

/** Share of the day's energy that was served, 0 … 1. */
export function servedShare(hours: readonly Hour[]): number {
  const demand = hours.reduce((sum, hour) => sum + hour.demand, 0);
  const served = hours.reduce((sum, hour) => sum + hour.plants + hour.battery, 0);
  return demand > 0 ? Math.min(1, served / demand) : 1;
}

/** Hours of blackout a day: each hour counts for the share of the city in the dark. */
export const darkHours = (hours: readonly Hour[]) => hours.reduce((sum, hour) => sum + hour.dark, 0);
