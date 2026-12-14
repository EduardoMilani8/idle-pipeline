<!--
  Between two eras: the old era's notebook closes (its cover swings shut over
  the page), the label says which era ended, and it fades to reveal the next
  era's sheet. Only shown when animations are on.
-->
<script lang="ts">
  import type { ThemeTokens } from '../eras/types';
  import { t } from '../i18n';

  interface Props {
    theme: ThemeTokens;
    number: number;
    name: string;
    /** Small caps line above the name ("caderno de campo"). */
    label: string;
  }

  let { theme, number, name, label }: Props = $props();
</script>

<div
  class="capa"
  style:--capa={theme.track}
  style:--tinta={theme.inkStrong}
  style:--etiqueta={theme.paperLight}
  style:--font-display={theme.fontDisplay}
  style:--font-hand={theme.fontHand}
  style:font-family={theme.fontMono}
  aria-hidden="true"
>
  <div class="etiqueta">
    <p class="caderno">{label}</p>
    <p class="nome">{name}</p>
    <p class="fim">{t.teaser.eraDone(number)}</p>
  </div>
</div>

<style>
  .capa {
    position: fixed;
    inset: 0;
    z-index: 20;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--capa);
    transform-origin: left center;
    animation: fecha 1.6s cubic-bezier(0.5, 0, 0.3, 1) both;
    pointer-events: none;
  }
  /* The cover swings shut from the right, stays a moment, then fades. */
  @keyframes fecha {
    0% {
      transform: perspective(1600px) rotateY(-80deg);
      opacity: 0;
    }
    35% {
      transform: perspective(1600px) rotateY(0deg);
      opacity: 1;
    }
    70% {
      transform: none;
      opacity: 1;
    }
    100% {
      transform: none;
      opacity: 0;
    }
  }
  .etiqueta {
    min-width: 300px;
    padding: 22px 32px;
    background: var(--etiqueta);
    border: 2px solid var(--tinta);
    outline: 1px solid var(--tinta);
    outline-offset: -8px;
    color: var(--tinta);
    text-align: center;
    transform: rotate(-1.5deg);
  }
  .caderno {
    margin: 0;
    font-size: 11px;
    letter-spacing: 0.16em;
    text-transform: uppercase;
  }
  .nome {
    margin: 8px 0 0;
    font-family: var(--font-display);
    font-size: 40px;
    line-height: 1.05;
  }
  .fim {
    margin: 6px 0 0;
    font-family: var(--font-hand);
    font-weight: 600;
    font-size: 24px;
  }
</style>
