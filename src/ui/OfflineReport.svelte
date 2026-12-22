<!--
  "Printed" report when the player comes back: continuous form paper from a
  dot-matrix printer (sprocket holes on both sides, perforation) feeding out
  line by line.
-->
<script lang="ts">
  import type { GameOfflineResult } from '../worlds/logic';
  import { formatDecimal, formatDuration } from '../core/format';
  import type { CurrencyTexts } from '../eras/types';
  import { t } from '../i18n';
  import Overlay from './Overlay.svelte';

  interface Props {
    report: GameOfflineResult;
    /** The era's currency: what was made, in its unit. */
    currency: CurrencyTexts;
    oncontinue: () => void;
  }

  let { report, currency, oncontinue }: Props = $props();

  /** Width of a printed line, in characters (dot leaders fill the gap). */
  const COLUMNS = 34;
  const line = (label: string, value: string) =>
    `${label} ${'.'.repeat(Math.max(2, COLUMNS - label.length - value.length - 2))} ${value}`;

  const rows = $derived([
    t.game.title.toUpperCase(),
    '='.repeat(COLUMNS),
    line(t.offline.away, formatDuration(report.awaySeconds)),
    line(currency.produced, currency.short(report.gained)),
    ...(report.patents >= 1 ? [line(t.worlds.offlinePatents, formatDecimal(Math.floor(report.patents), 0))] : []),
    ...(report.capped ? [t.offline.capped(formatDuration(report.capSeconds))] : []),
    '='.repeat(COLUMNS),
  ]);

  /** Seconds between printed lines. */
  const LINE_DELAY = 0.22;
</script>

<Overlay labelledby="report-title" onclose={oncontinue}>
  <div class="impressora">
    <div class="boca" aria-hidden="true"></div>
    <div class="papel" style:--lines={rows.length + 3}>
      <div class="furos esquerda" aria-hidden="true"></div>
      <div class="furos direita" aria-hidden="true"></div>
      <h2 id="report-title" class="titulo">{t.offline.title}</h2>
      <pre class="linhas">{#each rows as row, i (i)}<span style:animation-delay="{0.35 + i * LINE_DELAY}s">{row}</span>{/each}</pre>
      <button
        type="button"
        class="continuar"
        data-autofocus
        style:animation-delay="{0.35 + rows.length * LINE_DELAY}s"
        onclick={oncontinue}
      >
        {t.offline.continue}
      </button>
    </div>
  </div>
</Overlay>

<style>
  .impressora {
    position: relative;
    width: min(440px, calc(100vw - 32px));
    padding-top: 10px;
  }
  /* The printer's paper slot. */
  /* The printer and its paper keep their own colors in every era (dark eras too). */
  .impressora {
    --tinta: #1e1b18;
    --tinta-clara: #57524a;
    --folha: #fbf8f0;
  }
  .boca {
    position: absolute;
    left: -14px;
    right: -14px;
    top: 0;
    height: 14px;
    border-radius: 7px;
    background: var(--tinta);
    z-index: 1;
  }

  .papel {
    position: relative;
    margin: 0 4px;
    padding: 26px 46px 30px;
    background:
      /* faint "green bar" bands of continuous paper, in the phase's pencil tones */
      repeating-linear-gradient(
        to bottom,
        transparent 0 36px,
        rgba(207, 200, 184, 0.28) 36px 72px
      ),
      var(--folha);
    box-shadow: 0 18px 40px rgba(46, 45, 42, 0.22);
    transform-origin: top;
    /* Feeds out of the printer in small mechanical steps. */
    animation: feed 0.9s steps(9, end) both;
  }
  @keyframes feed {
    from {
      clip-path: inset(0 0 100% 0);
      transform: translateY(-24px);
    }
    to {
      clip-path: inset(0 0 0 0);
      transform: none;
    }
  }

  /* Sprocket holes and perforation on both margins. */
  .furos {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 30px;
    background-image: radial-gradient(circle at 15px 18px, var(--paper) 0 5px, #d9d2c2 5px 6px, transparent 6px);
    background-size: 30px 36px;
  }
  .furos.esquerda {
    left: 0;
    border-right: 1px dashed #cfc8b8;
  }
  .furos.direita {
    right: 0;
    border-left: 1px dashed #cfc8b8;
  }

  .titulo {
    margin: 0 0 14px;
    font-family: var(--font-mono);
    font-size: 11px;
    font-weight: 400;
    letter-spacing: 0.3em;
    text-transform: uppercase;
    color: var(--tinta-clara);
  }
  .linhas {
    margin: 0;
    font-family: var(--font-mono);
    font-size: 12px;
    line-height: 2;
    color: var(--tinta);
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  .linhas span {
    display: block;
    animation: print 0.18s steps(3, end) both;
  }
  @keyframes print {
    from {
      clip-path: inset(0 100% 0 0);
    }
    to {
      clip-path: inset(0 0 0 0);
    }
  }

  .continuar {
    display: block;
    margin: 22px 0 0 auto;
    min-width: 150px;
    height: 46px;
    padding: 0 22px;
    border: 1.5px solid var(--tinta);
    border-radius: 6px;
    background: var(--tinta);
    color: var(--folha);
    font-family: var(--font-mono);
    font-size: 14px;
    cursor: pointer;
    animation: appear 0.3s ease both;
  }
  .continuar:active {
    transform: scale(0.95);
  }
  @keyframes appear {
    from {
      opacity: 0;
    }
  }
</style>
