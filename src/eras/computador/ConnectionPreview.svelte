<!--
  The picture on the connection screen: what comes next (two computers, a
  floppy carried by hand and the cable still missing, the same sketch as the
  "Em breve: Rede local" screen), with the disk that goes along under it.
-->
<script lang="ts">
  import { t } from '../../i18n';
  import NetworkTeaser from './NetworkTeaser.svelte';
  import type { ComputadorStats } from './stats';

  let { stats }: { stats: ComputadorStats } = $props();
</script>

<figure>
  <NetworkTeaser />
  <figcaption>{t.transition.computador.previewCaption(t.computador.diskNames[stats.disk])}</figcaption>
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
