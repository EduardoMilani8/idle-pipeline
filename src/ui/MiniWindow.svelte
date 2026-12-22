<!--
  The mini window (docs/design/referencias/janelinha.dc.html): the era's
  small drawing, the total, the next piece with a progress bar and one button.
  Fluid layout, used in three places:
  - "pip": inside the floating Picture-in-Picture window ("Abrir o jogo").
  - "inline": in the tab, when the browser has no PiP ("Abrir o jogo").
  - "compact": narrow screens such as phones ("Mercado", plus Settings).
  The drawing is the clock: clicking it is a click on the crystal.
-->
<script lang="ts">
  import { formatPercent } from '../core/format';
  import { t } from '../i18n';
  import type { AnyEraModule } from '../eras/types';
  import type { Game } from './game.svelte';
  import { themeStyle } from './theme';
  import { wayOutOf } from './way-out';
  import WorldsIcon from './WorldsIcon.svelte';
  import EraDrawing from './EraDrawing.svelte';
  import WorldTag from './WorldTag.svelte';

  interface Props {
    game: Game;
    era: AnyEraModule;
    mode: 'pip' | 'inline' | 'compact';
    reduceMotion?: boolean;
    /** "Abrir o jogo" (pip, inline) or "Mercado" (compact). */
    onprimary: () => void;
    onsettings?: () => void;
    /** The map of the worlds, on phones, once it has something to show. */
    onworlds?: () => void;
  }

  let { game, era, mode, reduceMotion = false, onprimary, onsettings, onworlds }: Props = $props();

  const next = $derived(game.next);
  const progress = $derived(next ? Math.min(1, game.state.balance.div(next.cost).toNumber()) : 1);
  const nextName = $derived(next ? era.describeUpgrade(next, game.state).name : null);
  const wayOut = $derived(wayOutOf(game, era));
  const buyable = $derived(game.upgrades.filter((u) => u.canBuy).length);

  interface Float {
    id: number;
    text: string;
  }
  let floats: Float[] = $state([]);
  let nextId = 0;
  function click() {
    const gain = game.click();
    if (reduceMotion) return;
    const id = nextId++;
    floats = [...floats.slice(-4), { id, text: t.hud.gain(era.currency.short(gain)) }];
    setTimeout(() => (floats = floats.filter((f) => f.id !== id)), 900);
  }
</script>

<div class="mini" class:reduce-motion={reduceMotion} style={themeStyle(era.theme)}>
  <div class="moldura" aria-hidden="true"></div>
  <div class="conteudo">
    <div class="topo">
      <span class="titulo">{t.game.title}</span>
      <span class="fase">{t.game.eraLabel(era.number)}</span>
      {#if onworlds}
        <button type="button" class="icone" aria-label={game.labBuyable > 0 ? t.worlds.openBadge(game.labBuyable) : t.worlds.open} onclick={onworlds}><WorldsIcon /></button>
      {/if}
      {#if onsettings}
        <button type="button" class="icone" aria-label={t.hud.settings} onclick={onsettings}>
          <svg width="20" height="20" viewBox="0 0 22 22" aria-hidden="true">
            <g stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
              <line x1="3" y1="6" x2="19" y2="6" />
              <line x1="3" y1="11" x2="19" y2="11" />
              <line x1="3" y1="16" x2="19" y2="16" />
            </g>
            <g fill="var(--paper)" stroke="currentColor" stroke-width="1.6">
              <circle cx="8" cy="6" r="2.2" />
              <circle cx="14" cy="11" r="2.2" />
              <circle cx="7" cy="16" r="2.2" />
            </g>
          </svg>
        </button>
      {/if}
    </div>

    <div class="chip-area">
      {#key era.id}
        <EraDrawing View={era.MiniView} state={game.state} stats={game.stats} clicks={game.clicks} {reduceMotion} />
      {/key}
      <!-- Invisible button over the drawing: the drawing's own texts (IF, ID…) are not the button's name. -->
      <button
        type="button"
        class="chip"
        aria-label={era.clickTarget.aria(era.currency.short(game.clickValue))}
        onclick={click}
      ></button>
      {#each floats as float (float.id)}
        <span class="float" aria-hidden="true">{float.text}</span>
      {/each}
      {#if game.manual}
        <p class="dica" aria-hidden="true">{era.clickTarget.hint.join(' ')}</p>
      {/if}
    </div>

    <div>
      <p class="total">{era.currency.amount(game.state.balance)}</p>
      <p class="taxa">{era.currency.perSecond(game.production)}</p>
      <WorldTag planet={game.state.planet} planetSeconds={game.state.planetSeconds} {reduceMotion} compact />
    </div>

    <div class="proxima">
      {#if wayOut}
        <!-- the way out is ready: it waits in the market -->
        <p class="pronto">{t.transition.readyAria(wayOut.name, wayOut.feminine)}</p>
      {/if}
      {#if next && nextName}
        <p class="rotulo">{t.mini.nextPiece} <span class="nome">{nextName}</span></p>
        <div
          class="barra"
          role="progressbar"
          aria-label={t.mini.progressAria(nextName, formatPercent(progress))}
          aria-valuemin="0"
          aria-valuemax="100"
          aria-valuenow={Math.floor(progress * 100)}
        >
          <div class="cheio" style:width="{progress * 100}%"></div>
        </div>
        <p class="rotulo">{progress >= 1 ? t.mini.ready : formatPercent(Math.floor(progress * 100) / 100)}</p>
      {:else}
        <p class="rotulo">{t.mini.allDone}</p>
      {/if}
    </div>

    <button type="button" class="principal" onclick={onprimary}>
      {mode === 'compact' ? t.mini.market : t.mini.back}
      {#if mode === 'compact' && (buyable > 0 || wayOut)}
        <span class="badge" aria-hidden="true">{wayOut ? '!' : buyable}</span>
      {/if}
    </button>
  </div>
</div>

<style>
  .pronto {
    margin: 0 0 10px;
    font-family: var(--font-hand);
    font-weight: 600;
    font-size: 20px;
  }
  .mini {
    position: relative;
    min-height: 100%;
    display: flex;
    justify-content: center;
    background: var(--paper);
    color: var(--ink);
    font-family: var(--font-mono);
  }
  .moldura {
    position: absolute;
    inset: 10px;
    border: 1.5px solid var(--ink);
    pointer-events: none;
  }
  .conteudo {
    position: relative;
    width: 100%;
    max-width: 440px;
    min-height: 100%;
    padding: 30px 26px 28px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .topo {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .titulo {
    flex: 1;
    font-family: var(--font-display);
    font-size: 20px;
  }
  .fase {
    font-size: 11px;
    letter-spacing: 0.1em;
    color: var(--text-muted);
  }
  .icone {
    width: 44px;
    height: 44px;
    margin: -8px -6px -8px 0;
    padding: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    background: transparent;
    color: var(--ink);
    border: 1.5px solid var(--ink);
    border-radius: 8px;
    cursor: pointer;
  }

  .chip-area {
    position: relative;
  }
  .chip {
    position: absolute;
    inset: 0;
    padding: 0;
    background: transparent;
    border: 0;
    border-radius: 10px;
    cursor: pointer;
    transition: background 0.1s ease;
  }
  .chip:active {
    background: color-mix(in srgb, var(--ink) 9%, transparent);
  }
  .float {
    position: absolute;
    left: 50%;
    top: 0;
    pointer-events: none;
    font-family: var(--font-hand);
    font-weight: 600;
    font-size: 22px;
    opacity: 0;
    animation: rise 0.9s ease-out forwards;
  }
  @keyframes rise {
    from {
      transform: translate(-50%, 10px);
      opacity: 0;
    }
    20% {
      opacity: 1;
    }
    to {
      transform: translate(-50%, -26px);
      opacity: 0;
    }
  }
  .dica {
    margin: 6px 0 0;
    text-align: center;
    font-family: var(--font-hand);
    font-weight: 500;
    font-size: 20px;
  }

  .total {
    margin: 0;
    font-family: var(--font-display);
    font-size: 48px;
    line-height: 1;
    font-variant-numeric: tabular-nums;
    color: var(--ink-strong);
  }
  .taxa,
  .rotulo {
    margin: 6px 0 0;
    font-size: 12px;
    color: var(--text-muted);
  }
  .proxima .rotulo:first-child {
    margin: 0 0 6px;
  }
  .nome {
    font-family: var(--font-display);
    font-size: 16px;
    color: var(--ink);
  }
  .barra {
    height: 10px;
    border: 1.5px solid var(--ink);
    border-radius: 5px;
    overflow: hidden;
  }
  .cheio {
    height: 100%;
    background: var(--ink);
    transition: width 0.3s ease;
  }

  .principal {
    position: relative;
    margin-top: auto;
    min-height: 44px;
    background: transparent;
    border: 1.5px solid var(--ink);
    border-radius: 6px;
    font-family: var(--font-mono);
    font-size: 13px;
    color: var(--ink);
    cursor: pointer;
    transition: transform 0.15s ease;
  }
  .principal:active {
    transform: scale(0.95);
  }
  .badge {
    position: absolute;
    right: -10px;
    top: -10px;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    background: var(--ink);
    color: var(--paper);
    font-size: 11px;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .reduce-motion :global(*) {
    animation: none !important;
    transition: none !important;
  }
  @media (prefers-reduced-motion: reduce) {
    .mini :global(*) {
      animation: none !important;
      transition: none !important;
    }
  }
</style>
