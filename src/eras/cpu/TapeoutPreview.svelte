<!--
  The picture on the Tape-out screen: what comes next, the memory cut in
  rubylith film (the same glimpse the "Em breve: Cache" screen used to show),
  with the processor's clock under it.
-->
<script lang="ts">
  import { formatHz } from '../../core/format';
  import CacheTeaser from './CacheTeaser.svelte';
  import type { CpuStats } from './stats';

  let { stats }: { stats: CpuStats } = $props();
</script>

<figure>
  <CacheTeaser />
  <figcaption>CPU · {formatHz(stats.clockHz)}</figcaption>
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
