<!--
  The "?" card: appears in the market when the CPU starts to wait too much
  for memory. It cannot be bought; it points at the next phase.
-->
<script lang="ts">
  import { t } from '../i18n';
  import type { NextPhaseTeaser } from '../phases/types';

  let { teaser }: { teaser: NextPhaseTeaser } = $props();
</script>

<div class="entra">
  <div class="carta">
    <div class="info">
      <p class="name">{teaser.name}</p>
      <p class="effect">{teaser.effect}</p>
    </div>
    <button type="button" class="buy" aria-label={teaser.aria} disabled>{t.teaser.soon}</button>
  </div>
</div>

<style>
  .entra {
    animation: entra 0.5s 0.06s cubic-bezier(0.2, 0.9, 0.2, 1) both;
  }
  @keyframes entra {
    from {
      transform: translateX(28px);
      opacity: 0;
    }
  }
  .carta {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 16px 16px 16px 18px;
    background: var(--paper);
    border: 1.5px dashed var(--ink);
    border-radius: 6px;
  }
  .info {
    flex: 1;
    min-width: 0;
  }
  .name {
    margin: 0;
    font-family: var(--font-display);
    font-size: 30px;
    line-height: 1;
  }
  .effect {
    margin: 6px 0 0;
    font-family: var(--font-hand);
    font-weight: 500;
    font-size: 19px;
    line-height: 1.15;
    color: var(--ink);
  }
  .buy {
    flex: none;
    width: 104px;
    height: 48px;
    padding: 0;
    border-radius: 6px;
    border: 1.5px dashed var(--ink);
    background: transparent;
    color: var(--disabled);
    font-family: var(--font-mono);
    font-size: 13px;
  }
</style>
