<!--
  The picture on the first boot screen: what comes next (the disk and the
  power button sketched on the light table), with the memory's average access
  time under it, the piece that goes along.
-->
<script lang="ts">
  import { formatDecimal } from '../../core/format';
  import { t } from '../../i18n';
  import ComputerTeaser from './ComputerTeaser.svelte';
  import type { MemoriaStats } from './stats';

  let { stats }: { stats: MemoriaStats } = $props();
</script>

<figure>
  <ComputerTeaser />
  <figcaption>{t.transition.memoria.previewCaption(t.memoria.cycles(formatDecimal(stats.averageCycles)))}</figcaption>
</figure>

<style>
  figure {
    margin: 0;
  }
  figcaption {
    margin-top: 6px;
    font-size: 11px;
    color: var(--text-muted);
  }
</style>
