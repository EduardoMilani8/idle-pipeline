<!--
  The picture on the deploy screen: what comes next (the loss of a training
  run falling on graph paper, the same sketch as the "Em breve: IA" screen),
  with the datacenter's speedup under it, the piece that goes along.
-->
<script lang="ts">
  import { t } from '../../i18n';
  import AiTeaser from './AiTeaser.svelte';
  import { formatSpeedup } from './describe';
  import type { DatacenterStats } from './stats';

  let { stats }: { stats: DatacenterStats } = $props();
</script>

<figure>
  <AiTeaser />
  <figcaption>{t.transition.datacenter.previewCaption(formatSpeedup(stats.speedup))}</figcaption>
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
