<!--
  The map of the worlds and the Laboratory. Two uses of one screen:
  - "Mapa dos mundos" (top button): see each world, visit the colonies, spend
    Patentes in the Laboratory.
  - "Partida": the way out of the last era. The same map, with a button to
    leave for the chosen world.
  It keeps the look of the orbit era (an old celestial chart) in every era.
-->
<script lang="ts">
  import { formatDecimal, formatDuration } from '../core/format';
  import type { GameState } from '../core/state';
  import { orbitaTheme, ORBITA_COLORS as C } from '../eras/orbita/theme';
  import { t } from '../i18n';
  import { LAB, LAB_IDS, PATENTS, type LabId } from '../worlds/balance';
  import {
    allWorldsDone, canBuyLab, canDepart, colonyQuality, destinations, labCost, labLevel, labRevealed, patentsOnLeaving, patentsPerMinute, totalPatentsPerMinute,
  } from '../worlds/logic';
  import { MAP, MOONS, orbitKeyframes, PLANETS, RADIO, RADIO_SECONDS, YEAR_SECONDS } from '../worlds/motion';
  import { labEffect, worldFacts, worldRules } from '../worlds/texts';
  import { worldOf, WORLDS, type WorldId } from '../worlds/worlds';
  import { loopAnimation } from './loop-animation';
  import Overlay from './Overlay.svelte';
  import { themeStyle } from './theme';
  import WorldDisc from './WorldDisc.svelte';

  interface Props {
    state: GameState;
    reduceMotion?: boolean;
    ondepart: (to: WorldId) => void;
    onvisit: (id: WorldId) => void;
    onbuylab: (id: LabId) => void;
    onautobuy: (on: boolean) => void;
    onclose: () => void;
  }
  let { state: gameState, reduceMotion = false, ondepart, onvisit, onbuylab, onautobuy, onclose }: Props = $props();

  const w = t.worlds;
  const ready = $derived(canDepart(gameState));
  const options = $derived(ready ? destinations(gameState) : []);
  const here = $derived(worldOf(gameState.planet).id);
  const hasLab = $derived(Object.keys(gameState.colonies).length > 0 || gameState.patents > 0);

  let tab: 'worlds' | 'lab' = $state('worlds');
  let chosen: WorldId | null = $state(null);
  /** Until the player picks one: the next world to go to, or the one being played. */
  const selected = $derived(chosen ?? options.find((id) => !gameState.colonies[id]) ?? here);
  const world = $derived(worldOf(selected));
  const colony = $derived(gameState.colonies[selected]);
  const rules = $derived(worldRules(world));
  const patents = $derived(formatDecimal(Math.floor(gameState.patents), 0));
  const rate = (perMinute: number) => formatDecimal(perMinute, 1);

  /** Phones: the map without its side margins, with bigger names. */
  let windowWidth = $state(window.innerWidth);
  const narrow = $derived(windowWidth < 820);

  const BODIES = [
    { id: 'mercurio', size: 9 },
    { id: 'terra', size: 13 },
    { id: 'marte', size: 11 },
    { id: 'jupiter', size: 18 },
  ] as const;
  const moonOf = (id: string) => (id === 'terra' ? 'lua' : id === 'jupiter' ? 'europa' : null);
</script>

<!-- A world on the map: its disc, the "here" ring and the colony's radio waves. -->
{#snippet body(id: WorldId, size: number)}
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <g class="corpo" onclick={() => (chosen = id)}>
    <circle r={Math.max(size + 8, 16)} fill="transparent" />
    {#if gameState.colonies[id]}
      <circle class="radio" r={size + 16} fill="none" stroke={C.gold} stroke-width="1.4" {@attach loopAnimation(RADIO, { duration: RADIO_SECONDS, enabled: !reduceMotion })} />
    {/if}
    <WorldDisc {id} r={size} />
    {#if id === here}
      <circle r={size + 5} fill="none" stroke={C.cyan} stroke-width="1.6" stroke-dasharray="4 3" />
    {/if}
    {#if id === selected}
      <circle r={size + 9} fill="none" stroke={orbitaTheme.ink} stroke-width="1.6" />
    {/if}
  </g>
{/snippet}

<svelte:window bind:innerWidth={windowWidth} />

<Overlay labelledby="worlds-title" {onclose}>
  <div class="carta" style={themeStyle(orbitaTheme)}>
    <div class="topo">
      <h2 id="worlds-title">{ready ? w.departTitle : w.title}</h2>
      {#if hasLab}
        <div class="abas" role="group" aria-label={w.title}>
          <button type="button" aria-pressed={tab === 'worlds'} onclick={() => (tab = 'worlds')}>{w.tabWorlds}</button>
          <button type="button" aria-pressed={tab === 'lab'} onclick={() => (tab = 'lab')}>{w.tabLab}</button>
        </div>
        <p class="patentes"><strong>{w.patents(patents)}</strong><br />{w.rate(rate(totalPatentsPerMinute(gameState)))}</p>
      {/if}
      <button type="button" class="icon" aria-label={w.close} onclick={onclose}>
        <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
          <g stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
            <line x1="3" y1="3" x2="15" y2="15" />
            <line x1="15" y1="3" x2="3" y2="15" />
          </g>
        </svg>
      </button>
    </div>

    {#if tab === 'worlds'}
      {#if ready}
        <p class="pronta">
          {allWorldsDone(gameState)
            ? `${w.allDone} ${w.endStats(formatDuration(gameState.playTimeSeconds), rate(totalPatentsPerMinute(gameState)))}`
            : `${here === 'terra' ? '' : `${w.aiBuilds} `}${w.ready(w.from[here], rate(patentsOnLeaving(gameState)), PATENTS.founding)}`}
        </p>
      {/if}
      <div class="colunas">
        <div>
          <svg class="mapa" viewBox={narrow ? `${MAP.cx - 225} -10 450 ${MAP.height + 20}` : `0 0 ${MAP.width} ${MAP.height}`} role="img" aria-label={w.mapAria}>
            <g transform="translate({MAP.cx} {MAP.cy})">
              {#each BODIES as { id } (id)}
                <circle r={PLANETS[id].radius} fill="none" stroke={orbitaTheme.dashed} stroke-width="1" stroke-dasharray="3 5" />
              {/each}
              <circle r="22" fill={C.gold} opacity="0.25" />
              <circle r="15" fill={C.gold} />
              {#each BODIES as { id, size } (id)}
                {@const orbit = PLANETS[id]}
                {@const frames = orbitKeyframes(orbit)}
                {@const moonId = moonOf(id)}
                <g
                  class="orbita"
                  style:transform={String(frames[0].transform)}
                  {@attach loopAnimation(frames, { duration: orbit.years * YEAR_SECONDS, enabled: !reduceMotion })}
                >
                  {#if id === 'jupiter'}
                    <WorldDisc {id} r={size} />
                  {:else}
                    {@render body(id, size)}
                  {/if}
                  {#if moonId}
                    {@const moon = MOONS[moonId]}
                    {@const moonFrames = orbitKeyframes(moon)}
                    <circle r={moon.radius} fill="none" stroke={orbitaTheme.dashed} stroke-width="0.8" />
                    <g
                      class="orbita"
                      style:transform={String(moonFrames[0].transform)}
                      {@attach loopAnimation(moonFrames, { duration: moon.years * YEAR_SECONDS * 2, enabled: !reduceMotion })}
                    >
                      {@render body(moonId, 6)}
                    </g>
                  {/if}
                  <text
                    y={(moonId ? MOONS[moonId].radius + 10 : size) + 18}
                    text-anchor="middle"
                    font-family={orbitaTheme.fontHand}
                    font-weight="600"
                    font-size={narrow ? 24 : 17}
                    fill={orbitaTheme.ink}>{id === 'terra' || id === 'jupiter' ? w.withMoon[id] : w.names[id]}</text
                  >
                </g>
              {/each}
            </g>
          </svg>
          <p class="escala">{w.notToScale}</p>
          <div class="mundos" role="group" aria-label={ready ? w.chooseWorld : w.tabWorlds}>
            {#each WORLDS as { id } (id)}
              <button type="button" aria-pressed={selected === id} onclick={() => (chosen = id)}>
                <span class="nome">{w.names[id]}</span>
                <span class="situacao">
                  {id === here
                    ? w.here
                    : gameState.colonies[id]
                      ? w.colony(rate(patentsPerMinute(gameState, gameState.colonies[id])))
                      : w.unknown}
                </span>
              </button>
            {/each}
          </div>
        </div>

        <div class="ficha">
          <div class="cabeca">
            <svg width="72" height="72" viewBox="-36 -36 72 72" aria-hidden="true"><WorldDisc id={selected} r={34} /></svg>
            <h3>{w.names[selected]}</h3>
          </div>
          <p>{w.about[selected]}</p>
          <dl>
            {#each worldFacts(world) as { label, value } (label)}
              <div><dt>{label}</dt><dd>{value}</dd></div>
            {/each}
          </dl>
          {#if rules.length > 0}
            <h4>{w.rules}</h4>
            <ul>
              {#each rules as rule (rule)}<li>{rule}</li>{/each}
            </ul>
          {/if}
          {#if colony}
            <h4>{w.colonyTitle}</h4>
            <p>{w.quality(formatDecimal(colonyQuality(colony.results), 2))} · {w.took(formatDuration(colony.seconds))}</p>
          {/if}
          <div class="botoes">
            {#if colony}
              <button type="button" class="botao" aria-label={w.visitAria(w.from[selected])} onclick={() => onvisit(selected)}>{w.visit}</button>
            {/if}
            {#if options.includes(selected)}
              <button type="button" class="botao primario" onclick={() => ondepart(selected)}>{w.depart(w.to[selected])}</button>
            {/if}
          </div>
        </div>
      </div>
    {:else}
      <p class="pronta">{w.lab.intro}</p>
      <ul class="itens">
        {#each LAB_IDS.filter((id) => labRevealed(gameState, id)) as id (id)}
          {@const cost = labCost(gameState, id)}
          {@const level = labLevel(gameState, id)}
          <li class="item">
            <div>
              <p class="nome">{w.lab.names[id]}</p>
              <p class="efeito">{labEffect(gameState, id)}</p>
              <p class="niveis" aria-hidden="true">{'●'.repeat(level)}{'○'.repeat(LAB[id].costs.length - level)}</p>
            </div>
            {#if cost === null}
              <button type="button" class="botao" disabled aria-label={w.lab.maxAria(w.lab.names[id])}>{w.lab.max}</button>
            {:else}
              <button
                type="button"
                class="botao"
                class:primario={canBuyLab(gameState, id)}
                disabled={!canBuyLab(gameState, id)}
                aria-label={w.lab.buy(w.lab.names[id], cost)}
                onclick={() => onbuylab(id)}>{w.patents(String(cost))}</button
              >
            {/if}
          </li>
        {/each}
      </ul>
      {#if labLevel(gameState, 'comprador') > 0}
        <div class="linha">
          <div>
            <p class="nome" id="autobuy-label">{w.lab.autoBuy}</p>
            <p class="efeito">{w.lab.autoBuyHint}</p>
          </div>
          <button
            type="button"
            class="chave"
            role="switch"
            aria-checked={gameState.settings.autoBuy}
            aria-labelledby="autobuy-label"
            onclick={() => onautobuy(!gameState.settings.autoBuy)}><span></span></button
          >
        </div>
      {/if}
    {/if}
  </div>
</Overlay>

<style>
  .carta {
    width: min(1060px, calc(100vw - 32px - var(--reserve-left, 0px)));
    padding: 26px 30px 28px;
    background: var(--paper);
    color: var(--ink);
    font-family: var(--font-mono);
    font-size: 12px;
    line-height: 1.55;
    border: 2px solid var(--ink);
    outline: 1px solid var(--ink);
    outline-offset: -10px;
    box-shadow: 0 24px 60px rgba(0, 0, 0, 0.4);
    animation: chega 0.5s cubic-bezier(0.2, 0.9, 0.2, 1.04) both;
  }
  @keyframes chega {
    from {
      transform: translateY(20px);
      opacity: 0;
    }
  }
  p {
    margin: 0;
  }
  .topo {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px 18px;
  }
  h2 {
    flex: 1 1 auto;
    margin: 0;
    font-family: var(--font-display);
    font-size: 40px;
    font-weight: 400;
    line-height: 1;
  }
  .abas {
    display: flex;
    gap: 6px;
  }
  button {
    color: inherit;
    font: inherit;
    cursor: pointer;
  }
  .abas button,
  .mundos button {
    min-height: 44px;
    padding: 6px 14px;
    background: transparent;
    border: 1.5px solid var(--ink);
    border-radius: 6px;
  }
  button[aria-pressed='true'] {
    background: var(--ink);
    color: var(--paper);
  }
  .patentes {
    text-align: right;
  }
  .patentes strong {
    font-size: 15px;
    font-weight: 500;
  }
  .icon {
    width: 44px;
    height: 44px;
    padding: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    background: transparent;
    border: 1.5px solid var(--ink);
    border-radius: 8px;
  }
  .pronta {
    margin-top: 14px;
    max-width: 88ch;
  }
  .colunas {
    display: grid;
    grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
    gap: 28px;
    margin-top: 12px;
  }
  .mapa {
    display: block;
    width: 100%;
    height: auto;
  }
  .corpo {
    cursor: pointer;
  }
  .radio {
    opacity: 0.6;
  }
  .escala {
    text-align: center;
    color: var(--text-muted);
    font-size: 11px;
  }
  .mundos {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 6px;
    margin-top: 10px;
  }
  .mundos button {
    padding: 6px 4px;
    line-height: 1.3;
  }
  .mundos .nome {
    display: block;
    font-weight: 500;
  }
  .mundos .situacao {
    font-size: 10px;
  }
  .cabeca {
    display: flex;
    align-items: center;
    gap: 14px;
  }
  h3 {
    margin: 0;
    font-family: var(--font-display);
    font-size: 34px;
    font-weight: 400;
    line-height: 1;
  }
  .cabeca + p {
    margin-top: 10px;
  }
  h4 {
    margin: 14px 0 4px;
    font-size: 11px;
    font-weight: 500;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--text-muted);
  }
  dl {
    margin: 12px 0 0;
  }
  dl div {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    border-bottom: 1px dotted var(--dashed);
  }
  dt {
    color: var(--text-muted);
  }
  dd {
    margin: 0;
    text-align: right;
  }
  .ficha ul {
    margin: 0;
    padding-left: 16px;
  }
  .botoes {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: 16px;
  }
  .botao {
    min-width: 120px;
    min-height: 46px;
    padding: 0 16px;
    background: transparent;
    border: 1.5px solid var(--ink);
    border-radius: 6px;
    transition: transform 0.15s ease;
  }
  .botao.primario {
    background: var(--ink);
    color: var(--paper);
  }
  .botao:disabled {
    border-style: dashed;
    color: var(--disabled);
    cursor: default;
  }
  .botao:active:not(:disabled) {
    transform: scale(0.95);
  }

  .itens {
    margin: 14px 0 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 10px;
  }
  .item,
  .linha {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 12px 16px;
    background: var(--paper-light);
    border: 1.5px solid var(--dashed);
    border-radius: 6px;
  }
  .linha {
    margin-top: 14px;
  }
  .item .nome,
  .linha .nome {
    font-family: var(--font-display);
    font-size: 21px;
    line-height: 1.2;
  }
  .efeito {
    color: var(--text-muted);
  }
  .niveis {
    letter-spacing: 3px;
    font-size: 11px;
  }
  .item .botao {
    flex: none;
  }
  .chave {
    flex: none;
    width: 56px;
    height: 32px;
    padding: 3px;
    background: transparent;
    border: 1.5px solid var(--ink);
    border-radius: 16px;
  }
  .chave span {
    display: block;
    width: 23px;
    height: 23px;
    border-radius: 50%;
    border: 1.5px solid var(--ink);
    transition: transform 0.2s ease;
  }
  .chave[aria-checked='true'] span {
    background: var(--ink);
    transform: translateX(23px);
  }

  @media (max-width: 820px) {
    .carta {
      padding: 22px 18px;
    }
    h2 {
      font-size: 30px;
    }
    /* The close button stays beside the title. */
    .abas {
      order: 1;
    }
    .patentes {
      order: 2;
      margin-left: auto;
    }
    .colunas {
      grid-template-columns: minmax(0, 1fr);
    }
    .mundos {
      grid-template-columns: repeat(2, 1fr);
    }
    .item {
      flex-wrap: wrap;
    }
  }
</style>
