<!--
  Settings: reduce animations, the datasheet, export/import the save and
  erase the progress (with confirmation).
-->
<script lang="ts">
  import type { Component } from 'svelte';
  import type { EraStats } from '../core/era';
  import { SaveError } from '../core/save';
  import { t } from '../i18n';
  import Overlay from './Overlay.svelte';

  interface Props {
    reduceMotion: boolean;
    stats: EraStats;
    /** The current era's datasheet (its formula with the current values). */
    Datasheet: Component<{ stats: EraStats }>;
    /** Lines under the datasheet: what the Laboratory and this world do to the total. */
    notes?: string[];
    onreducemotion: (on: boolean) => void;
    /** Returns the save as a copyable string. */
    onexport: () => string;
    /** Loads a save string; throws SaveError when it is not valid. */
    onimport: (text: string) => void;
    onreset: () => void;
    onclose: () => void;
  }

  let { reduceMotion, stats, Datasheet, notes = [], onreducemotion, onexport, onimport, onreset, onclose }: Props = $props();

  let view: 'main' | 'datasheet' = $state('main');

  // Switching views removes the button that had the keyboard focus. The focus
  // goes to the button that leads back instead (not on the first view: the
  // overlay already places it).
  let switched = false;
  function show(next: 'main' | 'datasheet') {
    switched = true;
    view = next;
  }
  const focusOnShow = (element: HTMLElement) => {
    if (switched) element.focus();
  };
  let exported: string | null = $state(null);
  let copied = $state(false);
  let importOpen = $state(false);
  let importText = $state('');
  let importMessage: { ok: boolean; text: string } | null = $state(null);
  let confirmReset = $state(false);

  function doExport() {
    exported = onexport();
    copied = false;
  }

  async function copy() {
    if (!exported) return;
    try {
      await navigator.clipboard.writeText(exported);
      copied = true;
    } catch {
      // Clipboard blocked: the text is selected so the player can copy it.
      document.querySelector<HTMLTextAreaElement>('#export-text')?.select();
    }
  }

  function doImport() {
    try {
      onimport(importText);
      importMessage = { ok: true, text: t.settings.importDone };
      importText = '';
    } catch (error) {
      const newer = error instanceof SaveError && error.code === 'newer-version';
      importMessage = { ok: false, text: newer ? t.settings.importNewer : t.settings.importError };
    }
  }
</script>

<Overlay labelledby="settings-title" {onclose}>
  <div class="folha">
    <div class="topo">
      {#if view === 'datasheet'}
        <button type="button" class="voltar" onclick={() => show('main')} {@attach focusOnShow}>← {t.settings.back}</button>
      {/if}
      <h2 id="settings-title">{view === 'main' ? t.settings.title : t.datasheet.title}</h2>
      <button type="button" class="icon" aria-label={t.settings.close} onclick={onclose}>
        <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
          <g stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
            <line x1="3" y1="3" x2="15" y2="15" />
            <line x1="15" y1="3" x2="3" y2="15" />
          </g>
        </svg>
      </button>
    </div>

    {#if view === 'datasheet'}
      <Datasheet {stats} />
      {#each notes as note (note)}<p class="dica">{note}</p>{/each}
    {:else}
      <section>
        <div class="linha">
          <div>
            <p class="nome" id="reduce-label">{t.settings.reduceMotion}</p>
            <p class="dica">{t.settings.reduceMotionHint}</p>
          </div>
          <button
            type="button"
            class="switch"
            role="switch"
            aria-checked={reduceMotion}
            aria-labelledby="reduce-label"
            onclick={() => onreducemotion(!reduceMotion)}
          >
            <span class="knob"></span>
          </button>
        </div>
      </section>

      <section>
        <button type="button" class="botao largo" onclick={() => show('datasheet')} {@attach focusOnShow}>{t.settings.datasheet} →</button>
      </section>

      <section>
        <div class="dupla">
          <button type="button" class="botao" onclick={doExport}>{t.settings.export}</button>
          <button
            type="button"
            class="botao"
            aria-expanded={importOpen}
            onclick={() => {
              importOpen = !importOpen;
              importMessage = null;
            }}>{t.settings.import}</button
          >
        </div>
        {#if exported}
          <p class="dica">{t.settings.exportHint}</p>
          <textarea id="export-text" readonly rows="3" aria-label={t.settings.exportTitle} onfocus={(e) => e.currentTarget.select()}
            >{exported}</textarea
          >
          <button type="button" class="botao" onclick={copy}>{copied ? t.settings.copied : t.settings.copy}</button>
        {/if}
        {#if importOpen}
          <p class="dica">{t.settings.importHint}</p>
          <textarea rows="3" aria-label={t.settings.importTitle} bind:value={importText}></textarea>
          <button type="button" class="botao" disabled={!importText.trim()} onclick={doImport}>{t.settings.importAction}</button>
          {#if importMessage}
            <p class="mensagem" class:erro={!importMessage.ok} role="status">{importMessage.text}</p>
          {/if}
        {/if}
      </section>

      <section class="perigo">
        <p class="rotulo">{t.settings.dangerTitle}</p>
        {#if confirmReset}
          <p class="nome">{t.settings.resetConfirm}</p>
          <div class="dupla">
            <button type="button" class="botao cheio" onclick={onreset}>{t.settings.resetYes}</button>
            <button type="button" class="botao" onclick={() => (confirmReset = false)}>{t.settings.resetNo}</button>
          </div>
        {:else}
          <button type="button" class="botao" onclick={() => (confirmReset = true)}>{t.settings.reset}</button>
        {/if}
      </section>

      <p class="versao">
        {t.settings.version(__APP_VERSION__)} ·
        <a href="https://github.com/EduardoMilani8/idle-pipeline" target="_blank" rel="noopener">{t.settings.source}</a>
      </p>
    {/if}
  </div>
</Overlay>

<style>
  .folha {
    width: min(500px, calc(100vw - 32px));
    padding: 28px 30px 30px;
    background: var(--paper-light);
    border: 2px solid var(--ink);
    outline: 1px solid var(--ink);
    outline-offset: -10px;
    box-shadow: 0 24px 60px rgba(46, 45, 42, 0.22);
    animation: chega 0.4s cubic-bezier(0.2, 0.9, 0.2, 1.04) both;
  }
  @keyframes chega {
    from {
      transform: translateY(16px);
      opacity: 0;
    }
  }

  .topo {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 8px;
  }
  h2 {
    flex: 1;
    margin: 0;
    font-family: var(--font-display);
    font-size: 40px;
    font-weight: 400;
    line-height: 1;
  }
  .voltar {
    min-height: 44px;
    padding: 0 10px 0 0;
    background: transparent;
    border: 0;
    font-size: 12px;
    color: var(--text-muted);
    cursor: pointer;
  }

  section {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 18px 0;
    border-top: 1px dashed var(--dashed);
  }
  section:first-of-type {
    border-top: 0;
  }

  .linha {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
  }
  .nome {
    margin: 0;
    font-size: 13px;
  }
  .dica {
    margin: 4px 0 0;
    font-size: 11px;
    color: var(--text-muted);
  }
  .rotulo {
    margin: 0;
    font-size: 11px;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--text-muted);
  }

  /* On/off switch, drawn like the rest of the UI. */
  .switch {
    flex: none;
    position: relative;
    width: 64px;
    height: 44px;
    padding: 0;
    background: transparent;
    border: 0;
    cursor: pointer;
  }
  .switch::before {
    content: '';
    position: absolute;
    left: 4px;
    right: 4px;
    top: 10px;
    height: 24px;
    border: 1.5px solid var(--ink);
    border-radius: 12px;
    background: var(--paper);
    transition: background 0.2s ease;
  }
  .switch[aria-checked='true']::before {
    background: var(--ink);
  }
  .knob {
    position: absolute;
    left: 9px;
    top: 15px;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: var(--ink);
    transition:
      transform 0.2s ease,
      background 0.2s ease;
  }
  .switch[aria-checked='true'] .knob {
    transform: translateX(28px);
    background: var(--paper);
  }

  .dupla {
    display: flex;
    gap: 10px;
  }
  .dupla .botao {
    flex: 1;
  }
  .botao {
    min-height: 44px;
    padding: 0 16px;
    background: transparent;
    border: 1.5px solid var(--ink);
    border-radius: 6px;
    font-family: var(--font-mono);
    font-size: 13px;
    color: var(--ink);
    cursor: pointer;
    transition: transform 0.15s ease;
  }
  .botao:active:not(:disabled) {
    transform: scale(0.97);
  }
  .botao:disabled {
    border-style: dashed;
    color: var(--disabled);
    cursor: default;
  }
  .botao.largo {
    text-align: left;
  }
  .botao.cheio {
    background: var(--ink);
    color: var(--paper);
  }

  textarea {
    width: 100%;
    padding: 10px;
    resize: vertical;
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--ink);
    background: var(--paper);
    border: 1px solid var(--ink);
    border-radius: 4px;
    word-break: break-all;
  }
  .mensagem {
    margin: 0;
    font-size: 12px;
  }
  .mensagem.erro {
    color: var(--danger);
  }

  .versao {
    margin: 4px 0 0;
    font-size: 11px;
    color: var(--text-muted);
  }
  .versao a {
    color: var(--ink);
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
  }
</style>
