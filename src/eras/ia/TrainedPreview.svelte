<!--
  The picture on the finished training's screen: what comes next (the city
  around the campus), with the model's loss under it, the piece that goes along.
-->
<script lang="ts">
  import { t } from '../../i18n';
  import CityTeaser from './CityTeaser.svelte';
  import { formatLoss } from './describe';
  import type { IaStats } from './stats';

  let { stats }: { stats: IaStats } = $props();
</script>

<figure>
  <CityTeaser />
  <figcaption>{t.transition.ia.previewCaption(formatLoss(stats.loss))}</figcaption>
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
