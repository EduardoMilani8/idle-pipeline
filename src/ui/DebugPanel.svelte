<!--
  The test panel, only with ?debug in the address: jump to any era, put the
  era at its start, middle or end, set each piece's level, add balance, speed
  time up, simulate time away, and see the one-time screens again. Also
  exposes the game as window.__game for automated browser checks. Not part of
  the game itself, so it has its own neutral look, the same in every era.
-->
<script lang="ts" module>
  /** Width of the panel's column beside the game, when open on a big screen. */
  export const DEBUG_PANEL_COLUMN = 316;
  const PANEL_KEY = 'idle-pipeline:debug-panel';

  /** Open or folded, as last time (folded at first on small screens). */
  export function debugPanelInitiallyOpen(): boolean {
    try {
      const saved = localStorage.getItem(PANEL_KEY);
      if (saved !== null) return saved === 'open';
    } catch {
      // storage blocked: fall through
    }
    return window.innerWidth >= 700;
  }
</script>

<script lang="ts">
  import { D, ZERO } from '../core/decimal';
  import { formatDecimal } from '../core/format';
  import { ERA_DEBUG_PRESETS } from '../eras/debug-presets';
  import { currentEraModule, ERA_MODULES } from '../eras/registry';
  import { t } from '../i18n';
  import { LAB, LAB_IDS, type LabId } from '../worlds/balance';
  import { cycleNow, labLevel } from '../worlds/logic';
  import { worldOf, WORLDS } from '../worlds/worlds';
  import {
    applyEraMoment, earnedIn, fillEarlierPieces, foundColonies, setUpgradeLevel, showDepartureAgain, toggleDayNight, type EraMoment,
  } from './debug';
  import type { Game } from './game.svelte';
  import { wayOutOf } from './way-out';

  interface Props {
    game: Game;
    open?: boolean;
    /** A screen of the game (or the full-screen market on phones) is open. */
    covered?: boolean;
  }

  let { game, open = $bindable(true), covered = false }: Props = $props();
  const d = t.debug;

  $effect(() => {
    (window as unknown as { __game: Game }).__game = game;
  });

  function toggle(): void {
    open = !open;
    try {
      localStorage.setItem(PANEL_KEY, open ? 'open' : 'closed');
    } catch {
      // storage blocked: the panel just does not remember
    }
  }

  const era = $derived(currentEraModule(game.state));
  const ready = $derived(wayOutOf(game, era) !== null);
  /** The eras of this world's route. */
  const modules = $derived(ERA_MODULES.filter((module) => game.eras.some(({ id }) => id === module.id)));

  function goTo(eraId: string): void {
    fillEarlierPieces(game.state, game.eras, ERA_DEBUG_PRESETS, eraId);
    game.jumpToEra(eraId);
  }

  function moment(which: EraMoment): void {
    applyEraMoment(game.state, game.eras, ERA_DEBUG_PRESETS, which);
    if (which === 'start') game.clicks = 0;
    game.save();
  }

  function setLevel(id: string, level: number): void {
    setUpgradeLevel(game.state, game.eras, id, level);
    game.save();
  }

  function earn(seconds: number): void {
    const amount = earnedIn(seconds, game.stats.production, game.clickValue);
    game.state.balance = game.state.balance.add(amount);
    game.state.eraTotal = game.state.eraTotal.add(amount);
  }
  const times10 = () => (game.state.balance = game.state.balance.mul(10).add(D(1000)));
  const zero = () => (game.state.balance = ZERO);

  const SPEEDS = [1, 10, 100];
  const AWAY = [
    { label: '10 min', seconds: 10 * 60 },
    { label: '3 h', seconds: 3 * 60 * 60 },
  ];

  function departAgain(): void {
    showDepartureAgain(game.state);
    game.save();
  }
  function found(): void {
    foundColonies(game.state, ERA_DEBUG_PRESETS);
    game.save();
  }
  function setLab(id: LabId, level: number): void {
    game.state.lab[id] = Math.min(Math.max(0, level), LAB[id].costs.length);
    game.save();
  }

  let savedFlash = $state(false);
  function saveNow(): void {
    game.save();
    savedFlash = true;
    setTimeout(() => (savedFlash = false), 1500);
  }

  let confirmReset = $state(false);
  function reset(): void {
    if (!confirmReset) {
      confirmReset = true;
      setTimeout(() => (confirmReset = false), 4000);
      return;
    }
    confirmReset = false;
    game.timeScale = 1;
    game.reset();
  }
</script>

<aside class="debug" class:fechado={!open} class:coberto={covered} aria-label={d.aria} style:--column="{DEBUG_PANEL_COLUMN}px">
  <button type="button" class="cabecalho" aria-expanded={open} onclick={toggle}>
    <span><span aria-hidden="true">🔧</span> {d.title}</span>
    <span aria-hidden="true">{open ? '▾' : '▸'}</span>
  </button>

  {#if open}
    <div class="corpo">
      <section>
        <p class="secao">{d.now}</p>
        <p><strong>{d.era(era.number, era.name)}</strong></p>
        <p>{game.manual ? d.byHand : d.production(`${era.currency.short(game.stats.production)}/s`)}</p>
        <p>{d.balance(era.currency.amount(game.state.balance))}</p>
        <p class:pronta={ready}>{ready ? d.statusReady : d.statusOnTheWay}</p>
        <p class="nota">{d.playTime(formatDecimal(game.state.playTimeSeconds / 60, 1))}</p>
      </section>

      <section>
        <p class="secao">{d.goToEra}</p>
        <div class="eras">
          {#each modules as module (module.id)}
            <button type="button" aria-pressed={game.state.era === module.id} onclick={() => goTo(module.id)}>
              <span class="numero">{module.number}</span>
              <span>{module.name}</span>
            </button>
          {/each}
        </div>
        <p class="nota">{d.goToEraNote}</p>
      </section>

      <section>
        <p class="secao">{d.moment}</p>
        <div class="linha">
          <button type="button" onclick={() => moment('start')}>{d.start}</button>
          <button type="button" onclick={() => moment('middle')}>{d.middle}</button>
          <button type="button" onclick={() => moment('end')}>{d.end}</button>
        </div>
        <p class="nota">{d.momentNote}</p>
      </section>

      <section>
        <p class="secao">{d.balanceTitle}</p>
        <div class="linha">
          <button type="button" onclick={() => earn(60)}>{d.plusMinute}</button>
          <button type="button" onclick={() => earn(60 * 60)}>{d.plusHour}</button>
          <button type="button" onclick={times10}>{d.times10}</button>
          <button type="button" onclick={zero}>{d.zero}</button>
        </div>
      </section>

      <section>
        <p class="secao">{d.time}</p>
        <div class="linha" role="group" aria-label={d.speed}>
          <span class="rotulo">{d.speed}</span>
          {#each SPEEDS as speed (speed)}
            <button type="button" aria-pressed={game.timeScale === speed} aria-label={d.speedAria(speed)} onclick={() => (game.timeScale = speed)}>
              ×{speed}
            </button>
          {/each}
        </div>
        <div class="linha">
          {#each AWAY as away (away.seconds)}
            <button type="button" onclick={() => game.creditAway(away.seconds)}>{d.away(away.label)}</button>
          {/each}
        </div>
        <p class="nota">{d.awayNote}</p>
      </section>

      <section>
        <p class="secao">{d.screens}</p>
        <div class="linha">
          <button type="button" onclick={departAgain}>{d.departAgain}</button>
          <button
            type="button"
            aria-pressed={game.state.settings.reduceMotion}
            onclick={() => game.setReduceMotion(!game.state.settings.reduceMotion)}
          >
            {d.reduceMotion}
          </button>
        </div>
      </section>

      <section>
        <p class="secao">{d.worlds}</p>
        <div class="linha">
          {#each WORLDS as { id } (id)}
            <button type="button" aria-pressed={game.state.planet === id} onclick={() => game.jumpToWorld(id)}>{t.worlds.names[id]}</button>
          {/each}
        </div>
        <p class="nota">{d.worldsNote}</p>
        <div class="linha">
          <button type="button" onclick={found}>{d.foundAll}</button>
          <button type="button" onclick={() => (game.state.patents += 100)}>{d.plusPatents}</button>
          <button
            type="button"
            aria-pressed={cycleNow(game.state.planet, game.state.planetSeconds).dark}
            disabled={!worldOf(game.state.planet).cycle}
            onclick={() => toggleDayNight(game.state)}>{d.dayNight}</button
          >
        </div>
        <p class="nota">{d.patents(formatDecimal(game.state.patents, 1))}</p>
        <ul class="pecas" aria-label={d.lab}>
          {#each LAB_IDS as id (id)}
            {@const name = t.worlds.lab.names[id]}
            {@const level = labLevel(game.state, id)}
            {@const top = LAB[id].costs.length}
            <li>
              <span class="nome">{name}</span>
              <span class="nivel">{d.level(level, top)}</span>
              <button type="button" aria-label={d.less(name)} disabled={level === 0} onclick={() => setLab(id, level - 1)}>−</button>
              <button type="button" aria-label={d.more(name)} disabled={level === top} onclick={() => setLab(id, level + 1)}>+</button>
              <button type="button" aria-label={d.max(name)} disabled={level === top} onclick={() => setLab(id, top)}>máx</button>
            </li>
          {/each}
        </ul>
      </section>

      <section>
        <p class="secao">{d.pieces}</p>
        <ul class="pecas">
          {#each game.upgrades as upgrade (upgrade.def.id)}
            {@const name = era.describeUpgrade(upgrade, game.state).name}
            <li class:oculta={!upgrade.revealed}>
              <span class="nome">
                {name}
                {#if !upgrade.revealed}<em>({d.hidden})</em>{/if}
              </span>
              <span class="nivel">{d.level(upgrade.level, upgrade.def.maxLevel)}</span>
              <button type="button" aria-label={d.less(name)} disabled={upgrade.level === 0} onclick={() => setLevel(upgrade.def.id, upgrade.level - 1)}>−</button>
              <button type="button" aria-label={d.more(name)} disabled={upgrade.maxed} onclick={() => setLevel(upgrade.def.id, upgrade.level + 1)}>+</button>
              <button type="button" aria-label={d.max(name)} disabled={upgrade.maxed} onclick={() => setLevel(upgrade.def.id, upgrade.def.maxLevel)}>máx</button>
            </li>
          {/each}
        </ul>
      </section>

      <section>
        <p class="secao">{d.game}</p>
        <div class="linha">
          <button type="button" onclick={saveNow}>{savedFlash ? d.saved : d.save}</button>
          <button type="button" class:perigo={confirmReset} onclick={reset}>{confirmReset ? d.resetConfirm : d.reset}</button>
        </div>
      </section>
    </div>
  {/if}
</aside>

<style>
  /*
   * Big screens: open, the panel fills a column on the left and the game
   * shrinks to fit beside it (App passes the column to the Stage), so the
   * panel never covers a click target. Folded, it is a small tab at the
   * bottom left. Below the screens over the game (z-index 10), which dim it.
   */
  .debug {
    position: fixed;
    left: 8px;
    top: 8px;
    bottom: 8px;
    z-index: 9;
    display: flex;
    flex-direction: column;
    width: calc(var(--column) - 16px);
    color: #2a2926;
    background: #fffdf8;
    border: 1.5px solid #2a2926;
    border-radius: 8px;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25);
    font-family: ui-sans-serif, system-ui, sans-serif;
    font-size: 12px;
    line-height: 1.35;
  }
  .debug.fechado {
    top: auto;
    width: auto;
  }
  .cabecalho {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    width: 100%;
    min-height: 36px;
    padding: 6px 12px;
    border: 0;
    border-radius: 8px;
    background: #2a2926;
    color: #fffdf8;
    font-weight: 600;
    font-size: 13px;
  }
  .corpo {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding: 4px 12px 12px;
  }
  /*
   * Phones (the mini layout): no room for a column, so the panel floats at
   * the top, under the full-screen market (z-index 5) when that is open.
   */
  @media (max-width: 699px) {
    .debug {
      bottom: auto;
      z-index: 4;
      width: calc(100vw - 16px);
      max-height: calc(100vh - 16px);
    }
    .debug.fechado {
      top: 8px;
      width: auto;
    }
    /* No room to share: while a screen of the game is open, the panel steps aside. */
    .debug.coberto {
      display: none;
    }
  }
  section {
    padding: 8px 0;
    border-bottom: 1px dashed #c9c4b8;
  }
  section:last-child {
    border-bottom: 0;
  }
  /* Section titles are plain text, not headings: the game page has no h1 to hang them under. */
  .secao {
    margin: 0 0 6px;
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: #5f5b52;
  }
  p {
    margin: 2px 0;
  }
  .pronta {
    color: #1f6b3a;
    font-weight: 600;
  }
  .nota {
    margin-top: 4px;
    font-size: 11px;
    color: #5f5b52;
  }
  button {
    min-height: 30px;
    padding: 4px 8px;
    border: 1px solid #2a2926;
    border-radius: 5px;
    background: #fff;
    color: #2a2926;
    font: inherit;
    cursor: pointer;
  }
  /* Only plain buttons light up (a pressed one, the header or the red one would lose their text). */
  button:hover:not(:disabled, [aria-pressed='true'], .cabecalho, .perigo) {
    background: #f1ede2;
  }
  button:disabled {
    opacity: 0.4;
    cursor: default;
  }
  button[aria-pressed='true'] {
    background: #2a2926;
    color: #fffdf8;
  }
  .perigo {
    background: #a3322a;
    border-color: #a3322a;
    color: #fff;
  }
  .linha {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
  }
  .rotulo {
    margin-right: 4px;
  }
  .eras {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 4px;
  }
  .eras button {
    display: flex;
    align-items: center;
    gap: 6px;
    text-align: left;
  }
  .numero {
    font-weight: 700;
    font-size: 14px;
  }
  .pecas {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .pecas li {
    display: grid;
    grid-template-columns: 1fr auto 30px 30px 40px;
    align-items: center;
    gap: 4px;
    padding: 2px 0;
  }
  .pecas li.oculta .nome {
    color: #5f5b52;
  }
  .pecas em {
    margin-left: 4px;
    font-size: 10px;
  }
  .nivel {
    font-variant-numeric: tabular-nums;
  }
  .pecas button {
    padding: 2px 0;
    text-align: center;
  }
</style>
