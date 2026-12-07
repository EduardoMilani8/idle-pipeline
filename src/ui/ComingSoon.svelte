<!--
  End of a phase in v0.1: the bottleneck has been reached (or every piece was
  bought), the next phase is not built yet. Each moment shows this once; the
  game keeps running.
-->
<script lang="ts">
  import type { Component } from 'svelte';
  import { t } from '../i18n';
  import type { NextPhaseTeaser } from '../phases/types';
  import Overlay from './Overlay.svelte';

  interface Props {
    teaser: NextPhaseTeaser;
    /** Small caps line above the title ("Fase 1 completa"). */
    label: string;
    Preview?: Component;
    oncontinue: () => void;
  }

  let { teaser, label, Preview, oncontinue }: Props = $props();
</script>

<Overlay labelledby="coming-soon-title" describedby="coming-soon-body" onclose={oncontinue} closeOnBackdrop={false}>
  <div class="folha">
    <div class="texto">
      <p class="rotulo">{label}</p>
      <h2 id="coming-soon-title">{teaser.title}</h2>
      <p id="coming-soon-body" class="corpo">{teaser.body}</p>
    </div>
    {#if Preview}
      <div class="previa"><Preview /></div>
    {/if}
    <button type="button" class="continuar" onclick={oncontinue}>{t.teaser.continue}</button>
  </div>
</Overlay>

<style>
  .folha {
    width: min(680px, calc(100vw - 32px));
    padding: 36px 40px 32px;
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 24px 32px;
    background: var(--paper-light);
    border: 2px solid var(--ink);
    outline: 1px solid var(--ink);
    outline-offset: -10px;
    box-shadow: 0 24px 60px rgba(46, 45, 42, 0.22);
    animation: chega 0.6s cubic-bezier(0.2, 0.9, 0.2, 1.04) both;
  }
  @keyframes chega {
    from {
      transform: translateY(24px) rotate(-1deg);
      opacity: 0;
    }
  }
  @media (max-width: 600px) {
    .folha {
      grid-template-columns: 1fr;
      padding: 28px 24px 24px;
    }
  }

  .rotulo {
    margin: 0;
    font-size: 11px;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--text-muted);
  }
  h2 {
    margin: 10px 0 0;
    font-family: var(--font-display);
    font-size: 46px;
    font-weight: 400;
    line-height: 1.05;
  }
  .corpo {
    margin: 16px 0 0;
    max-width: 360px;
    font-size: 13px;
    line-height: 1.6;
  }
  .previa {
    align-self: center;
  }
  .continuar {
    grid-column: 1 / -1;
    justify-self: end;
    min-width: 160px;
    height: 48px;
    padding: 0 24px;
    border: 1.5px solid var(--ink);
    border-radius: 6px;
    background: var(--ink);
    color: var(--paper);
    font-family: var(--font-mono);
    font-size: 14px;
    cursor: pointer;
    transition: transform 0.15s ease;
  }
  .continuar:active {
    transform: scale(0.95);
  }
</style>
