<!--
  The picture on a way-out screen: a glimpse of what comes next, with the
  piece that goes along written under it.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';

  let { caption, children }: { caption: string; children: Snippet } = $props();
</script>

<figure>
  {@render children()}
  <figcaption>{caption}</figcaption>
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
