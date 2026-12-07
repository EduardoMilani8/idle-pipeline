// `npm run sim`: prints the Phase 1 pacing table and checks the goals.
// Exits with code 1 when a goal is missed, so it can also run in CI.
import { formatHz, formatNumber, formatPercent } from '../src/core/format';
import { checkGoals, simulatePhase1 } from '../src/sim/pacing';

function clock(seconds: number): string {
  const s = Math.round(seconds);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

const result = simulatePhase1();

const header = ['#', 'time', 'wait', 'upgrade', 'lvl', 'cost', 'IPS after', 'clock', 'mem eff.'];
const table = result.rows.map((row) => [
  String(row.index),
  clock(row.time),
  `${row.wait.toFixed(1)} s`,
  row.upgradeId.replace('cpu.', ''),
  String(row.level),
  formatNumber(row.cost),
  formatNumber(row.ipsAfter, { round: true }),
  formatHz(row.clockHzAfter),
  formatPercent(row.efficiencyAfter),
]);

const widths = header.map((h, i) => Math.max(h.length, ...table.map((r) => r[i].length)));
const line = (cells: string[]) => cells.map((c, i) => c.padStart(widths[i])).join('  ');

console.log(line(header));
console.log(widths.map((w) => '─'.repeat(w)).join('  '));
for (const row of table) console.log(line(row));
console.log();

if (result.teaserSeconds !== null) console.log(`"?" card (Cache) appears at ${clock(result.teaserSeconds)}`);
console.log(
  result.completeSeconds !== null
    ? `Phase 1 complete at ${clock(result.completeSeconds)} after ${result.rows.length} purchases`
    : 'Phase 1 never completed',
);
console.log();

const checks = checkGoals(result);
for (const check of checks) console.log(`${check.ok ? '✓' : '✗'} ${check.label}: ${check.detail}`);
process.exitCode = checks.every((c) => c.ok) ? 0 : 1;
