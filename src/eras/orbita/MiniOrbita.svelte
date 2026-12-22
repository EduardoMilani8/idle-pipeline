<!--
  Era 11 in the mini window: the Earth, the three orbits and a rocket on its
  way to the destination of now.
-->
<script lang="ts">
  import type { GameState } from '../../core/state';
  import { t } from '../../i18n';
  import { loopAnimation } from '../../ui/loop-animation';
  import { formatShare, formatTonnes } from './describe';
  import { ORBITA_LAYOUT as L } from './layout';
  import { padOn } from './logic';
  import { ORBITA_MOTION as MO, periodAt, transferKeyframes, TURN } from './motion';
  import type { OrbitaStats } from './stats';
  import { ORBITA_COLORS as C, orbitaTheme as theme } from './theme';

  interface Props {
    state: GameState;
    stats: OrbitaStats;
    clicks?: number;
    reduceMotion?: boolean;
  }

  // `state` renamed: inside a component it would clash with the $state rune.
  let { state: gameState, stats, reduceMotion = false }: Props = $props();

  const running = $derived(padOn(gameState));
  const animate = $derived(running && !reduceMotion);
  const S = L.sky;
  const trip = $derived(transferKeyframes(stats.destination));
  const r = $derived(S.orbits[stats.destination]);
</script>

<svg viewBox="0 0 288 116" aria-hidden="true">
  <defs><clipPath id="orbita-mini"><rect width="190" height="92" x="2" y="2" /></clipPath></defs>
  <g clip-path="url(#orbita-mini)">
    <g transform="translate(66 62) scale(0.46)">
      {#each S.orbits as orbit, i (orbit)}
        <circle r={orbit} fill="none" stroke={i === stats.destination && running ? C.gold : theme.disabled} stroke-width="2.4" stroke-dasharray="8 7" />
      {/each}
      <circle r={S.earth + 6} fill={C.earth} />
      <g class="gira" {@attach loopAnimation(TURN, { duration: MO.daySeconds, enabled: animate })}>
        <path d="M4 -4 C14 -12 24 -8 27 2 C26 12 14 14 8 8 Z M-6 6 C-14 6 -20 12 -15 22 C-8 27 -2 18 -6 6 Z" fill={C.land} />
      </g>
      <g transform="rotate(-24)">
        <g class="gira" {@attach loopAnimation(TURN, { duration: periodAt(r), enabled: animate })}>
          <circle cx={r} r={stats.destination === 2 ? 15 : 7} fill={stats.destination === 2 ? C.moon : theme.ink} />
          {#if running}
            <circle r="8" fill={C.gold} style:transform={animate ? undefined : String(trip[10].transform)} {@attach loopAnimation(trip, { duration: MO.tripSeconds[stats.destination], enabled: animate })} />
          {/if}
        </g>
      </g>
    </g>
  </g>
  <g font-family="Martian Mono, monospace" font-size="8" fill={theme.ink}>
    <text x="202" y="18">{formatTonnes(stats.rocketTonnes)}</text>
    <rect x="202" y="28" width="76" height="8" fill={C.cyan} />
    <rect x={278 - Math.max(2, stats.payloadShare * 76)} y="28" width={Math.max(2, stats.payloadShare * 76)} height="8" fill={C.gold} />
    <text x="202" y="50" fill={C.gold}>{t.orbita.payloadShare(formatShare(stats.payloadShare))}</text>
  </g>
  <text x="6" y="108" font-family="Martian Mono, monospace" font-size="9" fill={theme.ink}>
    {running ? t.orbita.mini(t.orbita.places[stats.destination], formatTonnes(stats.payloadTonnes)) : t.orbita.noPad}
  </text>
</svg>

<style>
  svg {
    display: block;
    width: 100%;
    height: auto;
  }
</style>
