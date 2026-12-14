<!--
  The way out of an era: what the player takes along and what it is worth in
  the next era. Going on is one way, so the safe choice ("Ainda não") has the
  focus; Escape and the background also mean "not yet".
-->
<script lang="ts">
  import { t } from '../i18n';
  import type { AnyEraModule } from '../eras/types';
  import type { EraStats } from '../core/era';
  import type { GameState } from '../core/state';
  import Overlay from './Overlay.svelte';

  interface Props {
    era: AnyEraModule;
    stats: EraStats;
    state: GameState;
    onconfirm: () => void;
    onlater: () => void;
  }

  let { era, stats, state: gameState, onconfirm, onlater }: Props = $props();
  const view = $derived(era.transitionView!);
</script>

<Overlay labelledby="transition-title" describedby="transition-body" onclose={onlater}>
  <div class="folha">
    <div class="texto">
      <p class="rotulo">{t.teaser.eraDone(era.number)}</p>
      <h2 id="transition-title">{view.name}</h2>
      <p id="transition-body" class="corpo">{view.body}</p>

      <h3>{t.transition.piece}</h3>
      <ul>
        {#each view.piece(stats, gameState) as line (line)}
          <li>{line}</li>
        {/each}
      </ul>
      <p class="bonus">{view.bonus(stats, gameState)}</p>
    </div>
    {#if view.Preview}
      <div class="previa"><view.Preview {stats} /></div>
    {/if}
    <p class="depois">{view.later}</p>
    <div class="botoes">
      <button type="button" class="botao" data-autofocus onclick={onlater}>{t.transition.later}</button>
      <button type="button" class="botao primario" onclick={onconfirm}>{view.confirm}</button>
    </div>
  </div>
</Overlay>

<style>
  .folha {
    width: min(680px, calc(100vw - 32px));
    padding: 36px 40px 32px;
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 20px 32px;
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
    .previa {
      justify-self: center;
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
    max-width: 380px;
    font-size: 13px;
    line-height: 1.6;
  }
  h3 {
    margin: 20px 0 0;
    font-size: 11px;
    font-weight: 500;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--text-muted);
  }
  ul {
    margin: 8px 0 0;
    padding: 0;
    list-style: none;
    font-size: 14px;
    line-height: 1.7;
  }
  li::before {
    content: '— ';
  }
  .bonus {
    margin: 8px 0 0;
    font-size: 14px;
    font-weight: 500;
  }
  .previa {
    align-self: center;
  }
  .depois {
    grid-column: 1 / -1;
    margin: 0;
    font-family: var(--font-hand);
    font-weight: 500;
    font-size: 20px;
    line-height: 1.2;
  }
  .botoes {
    grid-column: 1 / -1;
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 12px;
  }
  .botao {
    min-width: 140px;
    min-height: 48px;
    padding: 0 22px;
    border: 1.5px solid var(--ink);
    border-radius: 6px;
    background: transparent;
    color: var(--ink);
    font-family: var(--font-mono);
    font-size: 14px;
    cursor: pointer;
    transition: transform 0.15s ease;
  }
  .botao.primario {
    background: var(--ink);
    color: var(--paper);
  }
  .botao:active {
    transform: scale(0.95);
  }
</style>
