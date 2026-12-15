<!--
  The picture on the online screen: what comes next (the hall full of racks,
  the same sketch as the "Em breve: Datacenter" screen), with the users'
  satisfaction under it, the piece that goes along as the SLA.
-->
<script lang="ts">
  import { t } from '../../i18n';
  import DatacenterTeaser from './DatacenterTeaser.svelte';
  import { percent } from './describe';
  import type { RedeStats } from './stats';

  let { stats }: { stats: RedeStats } = $props();
</script>

<figure>
  <DatacenterTeaser />
  <figcaption>{t.transition.rede.previewCaption(percent(stats.satisfaction))}</figcaption>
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
