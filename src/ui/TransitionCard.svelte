<!--
  The way out of the era, at the top of the market once it is ready
  ("Primeiro wafer"). It costs nothing: it opens the screen where the player
  decides to go on or stay a little longer.
-->
<script lang="ts">
  import { t } from '../i18n';

  interface Props {
    name: string;
    effect: string;
    /** The name is feminine ("Conexão"): "pronta!". */
    feminine?: boolean;
    onopen: () => void;
  }

  let { name, effect, feminine = false, onopen }: Props = $props();
</script>

<div class="entra">
  <div class="carta">
    <div class="info">
      <p class="name">{name}</p>
      <p class="effect">{effect}</p>
    </div>
    <button type="button" class="buy" aria-label={`${t.transition.ready(feminine)} ${t.transition.open(name, feminine)}`} onclick={onopen}>
      {t.transition.ready(feminine)}
    </button>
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
    background: var(--paper-light);
    border: 2px solid var(--ink);
    outline: 1px solid var(--ink);
    outline-offset: -6px;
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
    border: 1.5px solid var(--ink);
    background: var(--ink);
    color: var(--paper);
    font-family: var(--font-hand);
    font-weight: 600;
    font-size: 22px;
    cursor: pointer;
    animation: chama 1.6s ease-in-out infinite;
    transition: transform 0.15s ease;
  }
  .buy:active {
    transform: scale(0.95);
  }
  @keyframes chama {
    0%,
    100% {
      box-shadow: 0 0 0 0 transparent;
    }
    50% {
      box-shadow: 0 0 0 5px color-mix(in srgb, var(--ink) 18%, transparent);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .buy {
      animation: none;
    }
  }
</style>
