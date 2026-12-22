// Throwaway tuner: random search + local refinement over a balance's costs.
import { simulateEra, type EraSimSetup } from '../src/sim/pacing';
import * as sims from '../src/sim/eras';
import { SPECS } from './_specs';

const [era, secondsArg, seedArg] = process.argv.slice(2);
const spec = SPECS[era];
let seed = Number(seedArg ?? 1);
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const set = (o: any, path: string, v: number) => { const k = path.split('.'); const last = k.pop()!; k.reduce((x, p) => x[p], o)[last] = v; };
const get = (o: any, path: string) => path.split('.').reduce((x, p) => x[p], o);
const setupOf = (p: Record<string, number>): EraSimSetup => {
  const b = structuredClone(spec.balance);
  for (const [k, v] of Object.entries(p)) set(b, k, v);
  return (sims as any)[spec.setup](b);
};
function cost(p: Record<string, number>): number {
  const setup = setupOf(p);
  const r = simulateEra(setup, { maxSeconds: 3600 });
  if (r.doneSeconds === null) return 1000;
  let c = Math.abs(r.doneSeconds / 60 - 17.4) * 3 + Math.max(0, r.maxWaitSeconds - 60) / 4 + Math.max(0, 46 - r.rows.length) / 2;
  const T = r.doneSeconds;
  for (const [id, wanted] of Object.entries(spec.spread as Record<string, number>)) {
    const times = r.rows.filter((x) => x.upgradeId === id).map((x) => x.time / T);
    c += Math.max(0, wanted - times.length) * 3;
    // evenly spread along the era
    times.forEach((t, i) => { const ideal = (i + 1) / (Math.max(wanted, times.length) + 0.5); c += Math.min(1, Math.abs(t - ideal)) * 1.5 / Math.sqrt(times.length); });
  }
  return c;
}
const keys = Object.keys(spec.params);
const start = Object.fromEntries(keys.map((k) => [k, get(spec.balance, k)]));
let best = { p: start, c: cost(start) };
const until = Date.now() + Number(secondsArg ?? 40) * 1000;
let n = 0;
while (Date.now() < until) {
  n++;
  const p: Record<string, number> = {};
  const wide = n < 250 || rnd() < 0.1;
  for (const k of keys) {
    const [lo, hi] = spec.params[k];
    p[k] = wide ? lo * (hi / lo) ** rnd() : rnd() < 0.4 ? Math.min(hi, Math.max(lo, best.p[k] * Math.exp((rnd() - 0.5) * 0.5))) : best.p[k];
  }
  const c = cost(p);
  if (c < best.c) best = { p, c };
}
const r = simulateEra(setupOf(best.p));
console.log(n, 'runs; cost', best.c.toFixed(2), 'min', (r.doneSeconds! / 60).toFixed(1), 'wait', r.maxWaitSeconds.toFixed(0), 'purchases', r.rows.length, JSON.stringify(Object.fromEntries(Object.entries(best.p).map(([k, v]) => [k, Number(v.toPrecision(3))]))));
const by: Record<string, string[]> = {};
for (const x of r.rows) (by[x.upgradeId] ??= []).push((x.time / 60).toFixed(1));
for (const [k, v] of Object.entries(by)) console.log(' ', k, v.join(' '));
