// `npm run sim`: prints the pacing table of every era and checks the goals.
// `npm run sim -- materia` runs one era, and `npm run sim -- marte` the eras of
// another world with its prices (only the summaries). Exits with code 1 when a goal is
// missed, so it can also run in CI.
import { checkGoals, simulateEra } from '../src/sim/pacing';
import { SIM_ERAS, worldSetups } from '../src/sim/eras';
import { WORLDS } from '../src/worlds/worlds';

function clock(seconds: number): string {
  const s = Math.round(seconds);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

const only = process.argv[2];
const world = WORLDS.find(({ id }) => id === only && id !== 'terra');
const setups = world ? worldSetups(world) : SIM_ERAS().filter((setup) => !only || setup.id === only);
if (setups.length === 0) {
  console.error(`Unknown era "${only}". Eras: ${SIM_ERAS().map((s) => s.id).join(', ')}`);
  process.exit(1);
}

let allOk = true;
for (const setup of setups) {
  const result = simulateEra(setup);

  const header = ['#', 'time', 'wait', 'upgrade', 'lvl', 'cost', 'production after', 'detail'];
  const table = result.rows.map((row) => [
    String(row.index),
    clock(row.time),
    `${row.wait.toFixed(1)} s`,
    row.upgradeId.replace(`${setup.id}.`, ''),
    String(row.level),
    setup.formatAmount(row.cost),
    `${setup.formatAmount(row.productionAfter)}/s`,
    row.detail,
  ]);
  const widths = header.map((h, i) => Math.max(h.length, ...table.map((r) => r[i].length)));
  const line = (cells: string[]) => cells.map((c, i) => (i === cells.length - 1 ? c : c.padStart(widths[i]))).join('  ');

  console.log(`\n=== ${setup.label} ===\n`);
  if (!world) {
    console.log(line(header));
    console.log(widths.map((w) => '─'.repeat(w)).join('  '));
    for (const row of table) console.log(line(row));
    console.log();
  }

  for (const [label, at] of Object.entries(result.milestones)) {
    console.log(at === null ? `${label}: never` : `${label} at ${clock(at)}`);
  }
  console.log(
    result.doneSeconds !== null
      ? `Era done at ${clock(result.doneSeconds)} after ${result.rows.length} purchases`
      : 'Era never done',
  );

  for (const check of checkGoals(result, setup.goals)) {
    console.log(`${check.ok ? '✓' : '✗'} ${check.label}: ${check.detail}`);
    allOk &&= check.ok;
  }
}
process.exitCode = allOk ? 0 : 1;
