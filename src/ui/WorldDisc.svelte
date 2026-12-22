<!--
  One world as a disc, for the map, the voyage and the world's sheet. Drawn
  around (0, 0) inside an SVG. The light comes from the left on every one.
-->
<script lang="ts">
  import type { WorldId } from '../worlds/worlds';

  interface Props {
    id: WorldId | 'jupiter';
    r: number;
  }
  let { id, r }: Props = $props();
  const uid = $props.id();

  const BASE: Record<Props['id'], string> = {
    terra: '#2F5D8C',
    lua: '#CFC8D8',
    marte: '#C8694A',
    europa: '#DCE9EE',
    mercurio: '#A8957F',
    jupiter: '#D9B48A',
  };
  const JUPITER_BANDS = [
    { y: -0.62, h: 0.16, fill: '#B98C62' },
    { y: -0.2, h: 0.2, fill: '#EAD3B2' },
    { y: 0.12, h: 0.2, fill: '#B98C62' },
    { y: 0.55, h: 0.18, fill: '#C79C70' },
  ];
  /** Craters as x, y, r in shares of the radius. */
  const CRATERS: Partial<Record<Props['id'], number[][]>> = {
    lua: [[-0.35, -0.3, 0.2], [0.25, 0.1, 0.26], [-0.2, 0.45, 0.14], [0.45, -0.45, 0.12], [-0.62, 0.12, 0.1]],
    mercurio: [[-0.3, -0.42, 0.16], [0.3, -0.2, 0.22], [-0.45, 0.25, 0.2], [0.12, 0.5, 0.15], [0.62, 0.25, 0.1], [-0.05, 0.02, 0.09]],
  };
</script>

<defs><clipPath id="{uid}-disco"><circle r="1" /></clipPath></defs>
<g transform="scale({r})">
  <g clip-path="url(#{uid}-disco)">
    <circle r="1" fill={BASE[id]} />
    {#if id === 'terra'}
      <path d="M-0.75 -0.5 C-0.4 -0.8 -0.1 -0.65 -0.2 -0.35 C-0.3 -0.1 -0.5 -0.1 -0.45 0.15 C-0.4 0.5 -0.3 0.75 -0.42 0.85 C-0.7 0.6 -0.62 0.2 -0.8 0 Z" fill="#6E9C7A" />
      <path d="M0.15 -0.6 C0.5 -0.8 0.95 -0.5 0.95 -0.2 C0.8 0 0.7 -0.1 0.6 0.1 C0.55 0.45 0.4 0.6 0.3 0.4 C0.25 0.1 0.05 0 0.1 -0.2 Z" fill="#6E9C7A" />
      <path d="M-1 -0.95 H1 V-0.86 C0.4 -0.76 -0.4 -0.76 -1 -0.86 Z" fill="#EFE9DC" />
    {:else if id === 'marte'}
      <path d="M-1 -0.98 H1 V-0.82 C0.3 -0.72 -0.3 -0.72 -1 -0.82 Z" fill="#F4E7DC" />
      <path d="M-0.55 0.12 C-0.2 0.0 0.2 0.18 0.62 0.05" fill="none" stroke="#8A3F2B" stroke-width="0.07" stroke-linecap="round" />
      <ellipse cx="-0.35" cy="-0.3" rx="0.3" ry="0.13" fill="#B2573B" />
      <ellipse cx="0.4" cy="0.5" rx="0.36" ry="0.16" fill="#B2573B" />
    {:else if id === 'europa'}
      <g fill="none" stroke="#A9705A" stroke-width="0.035" stroke-linecap="round">
        <path d="M-0.95 -0.2 C-0.4 -0.5 0.2 -0.1 0.95 -0.45" />
        <path d="M-0.8 0.5 C-0.2 0.1 0.3 0.4 0.95 0.05" />
        <path d="M-0.3 -0.95 C-0.1 -0.3 -0.35 0.3 0.05 0.98" />
        <path d="M0.5 -0.85 C0.3 -0.2 0.65 0.2 0.4 0.9" />
      </g>
    {:else if id === 'jupiter'}
      {#each JUPITER_BANDS as { y, h, fill } (y)}
        <rect x="-1" {y} width="2" height={h} {fill} />
      {/each}
      <ellipse cx="0.35" cy="0.36" rx="0.2" ry="0.11" fill="#C8694A" />
    {/if}
    {#each CRATERS[id] ?? [] as [x, y, size], i (i)}
      <circle cx={x} cy={y} r={size} fill="#000000" opacity="0.16" />
    {/each}
    <!-- the night side -->
    <path d="M0.25 -1 A1 1 0 0 1 0.25 1 A1.35 1.35 0 0 0 0.25 -1 Z" fill="#0A0718" opacity="0.45" />
  </g>
</g>
