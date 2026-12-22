<!-- The picture on the submarine cable's screen: the globe, and the continent's latency. -->
<script lang="ts">
  import { t } from '../../i18n';
  import PieceFigure from '../PieceFigure.svelte';
  import { formatMs } from './describe';
  import PlanetTeaser from './PlanetTeaser.svelte';
  import type { ContinenteStats } from './stats';

  let { stats }: { stats: ContinenteStats } = $props();
</script>

<PieceFigure caption={t.transition.continente.previewCaption(formatMs(stats.latencyMs))}>
  <PlanetTeaser />
</PieceFigure>
