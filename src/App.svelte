<script lang="ts">
  import { mount, onDestroy, onMount, unmount } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import { hasFlag } from './core/state';
  import { formatDecimal } from './core/format';
  import { t } from './i18n';
  import { currentEraModule } from './eras/registry';
  import { departSeenFlag, type ThemeTokens } from './eras/types';
  import ClickTarget from './ui/ClickTarget.svelte';
  import EraDrawing from './ui/EraDrawing.svelte';
  import ColonyVisit from './ui/ColonyVisit.svelte';
  import DebugPanel, { DEBUG_PANEL_COLUMN, debugPanelInitiallyOpen } from './ui/DebugPanel.svelte';
  import EraTransition from './ui/EraTransition.svelte';
  import { browserStorage, Game } from './ui/game.svelte';
  import Hud from './ui/Hud.svelte';
  import Market from './ui/Market.svelte';
  import MiniWindow from './ui/MiniWindow.svelte';
  import NotebookCover from './ui/NotebookCover.svelte';
  import OfflineReport from './ui/OfflineReport.svelte';
  import { openPip, pipSupported } from './ui/pip';
  import Settings from './ui/Settings.svelte';
  import Stage from './ui/Stage.svelte';
  import { themeStyle } from './ui/theme';
  import TopButtons from './ui/TopButtons.svelte';
  import Voyage from './ui/Voyage.svelte';
  import { wayOutOf } from './ui/way-out';
  import WorldMap from './ui/WorldMap.svelte';
  import WorldTag from './ui/WorldTag.svelte';
  import { cycleNow, labValue } from './worlds/logic';
  import { cardNote } from './worlds/texts';
  import { worldOf, type WorldId } from './worlds/worlds';

  const game = new Game(browserStorage());
  const era = $derived(currentEraModule(game.state));
  const debug = new URLSearchParams(location.search).has('debug');
  /** The test panel (?debug) is open: on a big screen it gets a column of its own, beside the game. */
  let debugOpen = $state(debug && debugPanelInitiallyOpen());
  const reserveLeft = $derived(debug && debugOpen ? DEBUG_PANEL_COLUMN : 0);
  const reduceMotion = $derived(game.state.settings.reduceMotion || prefersReducedMotion.current);

  // ---- layout: full drawing, or the mini layout (narrow screens / no PiP)
  /** Below this width the game uses the mini layout (phones). */
  const COMPACT_BELOW = 700;
  let viewportWidth = $state(window.innerWidth);
  const compact = $derived(viewportWidth < COMPACT_BELOW);
  /** "Modo janelinha" in a browser without Picture-in-Picture: mini layout in the tab. */
  let inlineMini = $state(false);
  let pipWindow: Window | null = null;

  let marketOpen = $state(false);
  let settingsOpen = $state(false);

  // ---- the end of an era: the "?" card hints at what comes, and gives way to
  // the way out once that is ready ("Tape-out", or the "Partida" in the last era).
  const wayOut = $derived(wayOutOf(game, era));
  const isLastEra = $derived(game.eras.at(-1)?.id === era.id);
  const teaser = $derived.by(() => {
    if (wayOut || !era.teaser?.isTeased(game.state)) return null;
    // Away from the Earth the route ends earlier, so the hint is another one.
    return isLastEra && era.transitionView ? { ...era.teaser, effect: t.worlds.teaserEffect } : era.teaser;
  });

  // ---- the way out of an era ("Primeiro wafer"): a card in the market opens
  // the screen; going on closes the old era's notebook over the page.
  let transitionOpen = $state(false);
  /** Time for the cover to swing shut before the era changes under it (see NotebookCover). */
  const COVER_SHUT_MS = 560;
  const COVER_MS = 1600;
  let cover: { theme: ThemeTokens; number: number; name: string; label: string } | null = $state(null);

  function goOn() {
    transitionOpen = false;
    marketOpen = false;
    if (reduceMotion || !era.transitionView) {
      game.advance();
      return;
    }
    cover = { theme: era.theme, number: era.number, name: era.transitionView.eraName, label: era.transitionView.coverLabel };
    setTimeout(() => game.advance(), COVER_SHUT_MS);
    setTimeout(() => (cover = null), COVER_MS);
  }

  // ---- the worlds: the map (it opens by itself the first time a world is
  // finished), the voyage and the visits to the colonies.
  let mapOpen = $state(false);
  let voyage: { from: WorldId; to: WorldId } | null = $state(null);
  let visiting: WorldId | null = $state(null);
  const departPending = $derived(game.departReady && !hasFlag(game.state, departSeenFlag(era.id)));

  function closeMap() {
    mapOpen = false;
    if (game.departReady) game.acknowledge(departSeenFlag(era.id));
  }

  function leaveFor(to: WorldId) {
    closeMap();
    marketOpen = false;
    if (reduceMotion) game.depart(to);
    else voyage = { from: worldOf(game.state.planet).id, to };
  }

  function visit(id: WorldId) {
    closeMap();
    visiting = id;
  }
  const visited = $derived(visiting ? game.state.colonies[visiting] : undefined);

  /** Under the datasheet: what is multiplied outside the era's own formula. */
  const datasheetNotes = $derived.by(() => {
    const notes: string[] = [];
    const tools = labValue(game.state, 'ferramentas');
    if (tools > 1) notes.push(t.worlds.toolsIncluded(formatDecimal(tools, 1)));
    const { dark, factor } = cycleNow(game.state.planet, game.state.planetSeconds);
    const names = t.worlds.cycle[game.state.planet];
    if (names) notes.push(t.worlds.cycleIncluded(dark ? names.dark : names.light, formatDecimal(factor, 1)));
    return notes;
  });

  /** One screen over the game at a time: report, the departure or the map, the way out, settings. */
  const activeOverlay = $derived(
    game.offlineReport
      ? 'report'
      : mapOpen || (departPending && !voyage)
        ? 'map'
        : transitionOpen && wayOut?.kind === 'era'
          ? 'transition'
          : settingsOpen
            ? 'settings'
            : null,
  );

  // ---- mini window
  async function openMiniWindow() {
    if (!pipSupported()) {
      inlineMini = true;
      return;
    }
    try {
      pipWindow = await openPip({
        width: 360,
        height: 500,
        title: t.game.title,
        mount: (target, win) => {
          const view = mount(MiniWindow, {
            target,
            props: {
              game,
              get era() {
                return era;
              },
              get reduceMotion() {
                return reduceMotion;
              },
              mode: 'pip' as const,
              onprimary: () => {
                win.close();
                window.focus();
              },
            },
          });
          return () => unmount(view);
        },
        onclose: () => {
          pipWindow = null;
          game.keepRunningWhenHidden = false;
          game.start(window);
          if (document.hidden) game.pause();
        },
      });
      if (pipWindow) {
        // The PiP window is never throttled: let it drive the loop.
        game.keepRunningWhenHidden = true;
        game.start(pipWindow);
      }
    } catch {
      inlineMini = true;
    }
  }

  // ---- lifecycle: hidden tab pauses (unless the mini window is open), closing saves
  function onvisibilitychange() {
    if (document.hidden) game.pause();
    else game.resume();
  }
  function onpagehide() {
    game.save();
  }

  onMount(() => {
    game.start(window);
    document.addEventListener('visibilitychange', onvisibilitychange);
    window.addEventListener('pagehide', onpagehide);
  });
  onDestroy(() => {
    document.removeEventListener('visibilitychange', onvisibilitychange);
    window.removeEventListener('pagehide', onpagehide);
    pipWindow?.close();
    game.stop();
  });
</script>

<svelte:window bind:innerWidth={viewportWidth} />

{#snippet market(isCompact: boolean)}
  <Market
    upgrades={game.upgrades}
    balance={game.state.balance}
    currency={era.currency}
    describe={(status) => era.describeUpgrade(status, game.state)}
    onbuy={(id) => game.buy(id)}
    {teaser}
    transition={wayOut}
    ontransition={() => (wayOut?.kind === 'departure' ? (mapOpen = true) : (transitionOpen = true))}
    note={(id) => cardNote(game.state.planet, id)}
    {reduceMotion}
    compact={isCompact}
    bind:open={marketOpen}
  />
{/snippet}

{#snippet overlays()}
  {#if activeOverlay === 'report' && game.offlineReport}
    <OfflineReport report={game.offlineReport} currency={era.currency} oncontinue={() => game.dismissReport()} />
  {:else if activeOverlay === 'map'}
    <WorldMap
      state={game.state}
      {reduceMotion}
      ondepart={leaveFor}
      onvisit={visit}
      onbuylab={(id) => game.buyLab(id)}
      onautobuy={(on) => game.setAutoBuy(on)}
      onclose={closeMap}
    />
  {:else if activeOverlay === 'transition'}
    <EraTransition {era} stats={game.stats} state={game.state} onconfirm={goOn} onlater={() => (transitionOpen = false)} />
  {:else if activeOverlay === 'settings'}
    <Settings
      reduceMotion={game.state.settings.reduceMotion}
      stats={game.stats}
      Datasheet={era.Datasheet}
      notes={datasheetNotes}
      onreducemotion={(on) => game.setReduceMotion(on)}
      onexport={() => game.exportSave()}
      onimport={(text) => game.importSave(text)}
      onreset={() => {
        game.reset();
        settingsOpen = false;
      }}
      onclose={() => (settingsOpen = false)}
    />
  {/if}
{/snippet}

<!-- The page's title for screen readers, inside each layout's main area. -->
{#snippet pageTitle()}
  <h1 class="sr-only">{t.game.title}</h1>
{/snippet}

{#if visiting && visited}
  <ColonyVisit id={visiting} colony={visited} home={worldOf(game.state.planet).id} {compact} {reduceMotion} {reserveLeft} onleave={() => (visiting = null)} />
{:else if compact || inlineMini}
  <div class="mini-shell" style={themeStyle(era.theme)}>
    <main class="mini-page" inert={activeOverlay !== null || marketOpen}>
      {@render pageTitle()}
      <MiniWindow
        {game}
        {era}
        mode={compact ? 'compact' : 'inline'}
        {reduceMotion}
        onprimary={() => (compact ? (marketOpen = true) : (inlineMini = false))}
        onsettings={compact ? () => (settingsOpen = true) : undefined}
        onworlds={compact && game.worldsOpen ? () => (mapOpen = true) : undefined}
      />
    </main>
    {#if compact}
      {@render market(true)}
    {/if}
    {@render overlays()}
  </div>
{:else}
  <Stage theme={era.theme} {reduceMotion} inert={activeOverlay !== null} {reserveLeft}>
    {@render pageTitle()}
    <Hud
      balance={game.state.balance}
      production={game.production}
      currency={era.currency}
      seconds={Math.floor(game.state.playTimeSeconds)}
    />
    <TopButtons
      onMiniWindow={openMiniWindow}
      onSettings={() => (settingsOpen = true)}
      onWorlds={game.worldsOpen ? () => (mapOpen = true) : undefined}
      labBuyable={game.labBuyable}
    />
    <WorldTag planet={game.state.planet} planetSeconds={game.state.planetSeconds} {reduceMotion} />
    {#key era.id}
      <EraDrawing View={era.View} state={game.state} stats={game.stats} clicks={game.clicks} {reduceMotion} />
    {/key}
    <ClickTarget
      target={era.clickTarget}
      currency={era.currency}
      manual={game.manual}
      value={game.clickValue}
      onclick={() => game.click()}
      {reduceMotion}
    />
    {@render market(false)}
    {#snippet overlay()}
      {@render overlays()}
    {/snippet}
  </Stage>
{/if}

{#if cover}
  <NotebookCover theme={cover.theme} number={cover.number} name={cover.name} label={cover.label} />
{/if}

{#if voyage}
  <Voyage from={voyage.from} to={voyage.to} oncovered={() => voyage && game.depart(voyage.to)} onend={() => (voyage = null)} />
{/if}

{#if debug}
  <DebugPanel {game} bind:open={debugOpen} covered={activeOverlay !== null || (compact && marketOpen)} />
{/if}

<style>
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    padding: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
    border: 0;
  }
  .mini-shell {
    position: fixed;
    inset: 0;
    overflow-y: auto;
    background: var(--paper);
    /* The era's ink, not the page's: dark eras have light text. */
    color: var(--ink);
  }
  .mini-page {
    min-height: 100%;
    display: flex;
    flex-direction: column;
  }
  .mini-page > :global(*) {
    flex: 1;
  }
</style>
