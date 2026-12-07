<script lang="ts">
  import { mount, onDestroy, onMount, unmount } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import { allBoughtFlag } from './core/engine';
  import { hasFlag } from './core/state';
  import { t } from './i18n';
  import { currentPhase, phaseNumber } from './phases/registry';
  import { allBoughtSeenFlag, comingSoonSeenFlag } from './phases/types';
  import ClockButton from './ui/ClockButton.svelte';
  import ComingSoon from './ui/ComingSoon.svelte';
  import DebugPanel from './ui/DebugPanel.svelte';
  import { browserStorage, Game } from './ui/game.svelte';
  import Hud from './ui/Hud.svelte';
  import Market from './ui/Market.svelte';
  import MiniWindow from './ui/MiniWindow.svelte';
  import OfflineReport from './ui/OfflineReport.svelte';
  import { openPip, pipSupported } from './ui/pip';
  import Settings from './ui/Settings.svelte';
  import Stage from './ui/Stage.svelte';
  import { themeStyle } from './ui/theme';
  import TopButtons from './ui/TopButtons.svelte';

  const game = new Game(browserStorage());
  const phase = $derived(currentPhase(game.state));
  const debug = new URLSearchParams(location.search).has('debug');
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

  // ---- end of phase screens: when the bottleneck is reached and when every
  // piece has been bought. Each one once.
  const teaser = $derived(phase.nextPhase?.isTeased(game.state) ? phase.nextPhase : null);
  const completePending = $derived(phase.isComplete(game.state) && !hasFlag(game.state, comingSoonSeenFlag(phase.id)));
  const allBoughtPending = $derived(
    hasFlag(game.state, allBoughtFlag(phase.id)) && !hasFlag(game.state, allBoughtSeenFlag(phase.id)),
  );
  const comingSoonLabel = $derived(
    completePending ? t.teaser.phaseDone(phaseNumber(phase)) : allBoughtPending ? t.teaser.allBought : null,
  );

  function closeComingSoon() {
    // Both at once (the last piece also hit the bottleneck): one screen is enough.
    if (completePending) game.acknowledge(comingSoonSeenFlag(phase.id));
    if (allBoughtPending) game.acknowledge(allBoughtSeenFlag(phase.id));
  }

  /** One screen over the game at a time: report first, then the phase screen, then settings. */
  const activeOverlay = $derived(
    game.offlineReport ? 'report' : comingSoonLabel && phase.nextPhase ? 'comingSoon' : settingsOpen ? 'settings' : null,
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
              get phase() {
                return phase;
              },
              get phaseNumber() {
                return phaseNumber(phase);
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
    instructions={game.state.instructions}
    describe={phase.describeUpgrade}
    onbuy={(id) => game.buy(id)}
    {teaser}
    {reduceMotion}
    compact={isCompact}
    bind:open={marketOpen}
  />
{/snippet}

{#snippet overlays()}
  {#if activeOverlay === 'report' && game.offlineReport}
    <OfflineReport report={game.offlineReport} oncontinue={() => game.dismissReport()} />
  {:else if activeOverlay === 'comingSoon' && phase.nextPhase && comingSoonLabel}
    <ComingSoon teaser={phase.nextPhase} label={comingSoonLabel} Preview={phase.nextPhase.Preview} oncontinue={closeComingSoon} />
  {:else if activeOverlay === 'settings'}
    <Settings
      reduceMotion={game.state.settings.reduceMotion}
      stats={game.stats}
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

{#if compact || inlineMini}
  <div class="mini-shell" style={themeStyle(phase.theme)}>
    <main class="mini-page" inert={activeOverlay !== null || marketOpen}>
      <MiniWindow
        {game}
        {phase}
        phaseNumber={phaseNumber(phase)}
        mode={compact ? 'compact' : 'inline'}
        {reduceMotion}
        onprimary={() => (compact ? (marketOpen = true) : (inlineMini = false))}
        onsettings={compact ? () => (settingsOpen = true) : undefined}
      />
    </main>
    {#if compact}
      {@render market(true)}
    {/if}
    {@render overlays()}
  </div>
{:else}
  <Stage theme={phase.theme} {reduceMotion} inert={activeOverlay !== null}>
    <Hud instructions={game.state.instructions} ips={game.stats.ips} seconds={Math.floor(game.state.playTimeSeconds)} />
    <TopButtons onMiniWindow={openMiniWindow} onSettings={() => (settingsOpen = true)} />
    <phase.View state={game.state} stats={game.stats} clicks={game.clicks} {reduceMotion} />
    <ClockButton manual={game.manualClock} value={game.clickValue} onclick={() => game.click()} {reduceMotion} />
    {@render market(false)}
    {#snippet overlay()}
      {@render overlays()}
    {/snippet}
  </Stage>
{/if}

{#if debug}
  <DebugPanel {game} />
{/if}

<style>
  .mini-shell {
    position: fixed;
    inset: 0;
    overflow-y: auto;
    background: var(--paper);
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
