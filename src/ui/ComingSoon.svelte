<!--
  End of a phase in v0.1: the bottleneck has been reached, the next phase is
  not built yet. Shown once (closing it sets a flag); the game keeps running.
-->
<script lang="ts">
  import { t } from '../i18n';
  import type { NextPhaseTeaser } from '../phases/types';
  import type { Component } from 'svelte';

  interface Props {
    teaser: NextPhaseTeaser;
    /** Small caps line above the title ("Fase 1 completa"). */
    label: string;
    Preview?: Component;
    oncontinue: () => void;
  }

  let { teaser, label, Preview, oncontinue }: Props = $props();

  let button: HTMLButtonElement | undefined = $state();
  $effect(() => button?.focus());

  function onkeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') oncontinue();
  }
</script>

<svelte:window {onkeydown} />

<div class="fundo" aria-hidden="true"></div>
<div class="folha" role="dialog" aria-modal="true" aria-labelledby="coming-soon-title" aria-describedby="coming-soon-body">
  <div class="texto">
    <p class="rotulo">{label}</p>
    <h2 id="coming-soon-title">{teaser.title}</h2>
    <p id="coming-soon-body" class="corpo">{teaser.body}</p>
  </div>
  {#if Preview}
    <div class="previa"><Preview /></div>
  {/if}
  <button bind:this={button} type="button" class="continuar" onclick={oncontinue}>{t.teaser.continue}</button>
</div>

<style>
  .fundo {
    position: absolute;
    inset: 0;
    background: rgba(46, 45, 42, 0.28);
    animation: aparece 0.4s ease both;
  }
  @keyframes aparece {
    from {
      opacity: 0;
    }
  }

  .folha {
    position: absolute;
    left: 300px;
    top: 190px;
    width: 680px;
    padding: 36px 40px 32px;
    display: grid;
    grid-template-columns: 1fr auto;
    grid-template-rows: 1fr auto;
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
    color: var(--ink);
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
