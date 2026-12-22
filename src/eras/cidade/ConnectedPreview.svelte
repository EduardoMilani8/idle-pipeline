<!-- The picture on the connected city's screen: the continent, and the city's latency. -->
<script lang="ts">
  import { t } from '../../i18n';
  import PieceFigure from '../PieceFigure.svelte';
  import ContinentTeaser from './ContinentTeaser.svelte';
  import { formatMs } from './describe';
  import type { CidadeStats } from './stats';

  let { stats }: { stats: CidadeStats } = $props();
</script>

<PieceFigure caption={t.transition.cidade.previewCaption(formatMs(stats.latencyMs))}>
  <ContinentTeaser />
</PieceFigure>
