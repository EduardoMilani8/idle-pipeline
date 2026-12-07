<!-- Top-right icon buttons: mini window and settings. -->
<script lang="ts">
  import { t } from '../i18n';

  interface Props {
    onMiniWindow?: () => void;
    onSettings?: () => void;
  }

  let { onMiniWindow, onSettings }: Props = $props();
</script>

<div class="buttons">
  <button type="button" class="icon" aria-label={t.hud.miniWindow} title={t.hud.miniWindow} onclick={onMiniWindow}>
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
      <rect x="2" y="3" width="18" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="1.6" />
      <rect x="10" y="10" width="7" height="6" fill="currentColor" />
    </svg>
  </button>
  <button type="button" class="icon" aria-label={t.hud.settings} title={t.hud.settings} onclick={onSettings}>
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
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
</div>

<style>
  .buttons {
    position: absolute;
    right: 48px;
    top: 46px;
    display: flex;
    gap: 8px;
  }
  .icon {
    width: 44px;
    height: 44px;
    padding: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    background: transparent;
    color: var(--ink);
    border: 1.5px solid var(--ink);
    border-radius: 8px;
    cursor: pointer;
    transition: transform 0.15s ease;
  }
  .icon:active {
    transform: scale(0.93);
  }
</style>
