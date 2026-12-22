<!-- The picture on the way out to orbit: the first rocket, and the planet's power. -->
<script lang="ts">
  import { t } from '../../i18n';
  import PieceFigure from '../PieceFigure.svelte';
  import { formatWatts } from './describe';
  import OrbitTeaser from './OrbitTeaser.svelte';
  import type { PlanetaStats } from './stats';

  let { stats }: { stats: PlanetaStats } = $props();
</script>

<PieceFigure caption={t.transition.planeta.previewCaption(formatWatts(stats.watts))}>
  <OrbitTeaser />
</PieceFigure>
