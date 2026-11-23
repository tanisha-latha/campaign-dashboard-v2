<script setup lang="ts">
// Horizontal bars with "count  pct%". The first bar is red, the rest dark,
// like "Where donations came from" and "What participants answered".
const props = withDefaults(
  defineProps<{ items: { label: string; count: number }[]; total: number; ranked?: boolean }>(),
  { ranked: false },
)

const rows = computed(() =>
  props.items.map((item) => ({ ...item, pct: percent(item.count, props.total) })),
)
</script>

<template>
  <ol class="ranked">
    <li v-for="(row, i) in rows" :key="row.label">
      <div class="ranked-line">
        <span :class="{ 'ranked-top': i === 0 }">
          <span v-if="ranked" class="ranked-n">{{ i + 1 }}</span>{{ row.label }}
        </span>
        <span class="num">
          <span class="muted">{{ formatNumber(row.count) }}</span>
          <strong class="ranked-pct">{{ row.pct }}%</strong>
        </span>
      </div>
      <div class="ranked-track">
        <div class="ranked-fill" :class="{ top: i === 0 }" :style="{ width: `${row.pct}%` }" />
      </div>
    </li>
  </ol>
</template>

<style scoped>
.ranked { list-style: none; margin: 0; padding: 0; display: grid; gap: 12px; }
.ranked-line { display: flex; justify-content: space-between; gap: 12px; font-size: 13px; margin-bottom: 5px; }
.ranked-top { font-weight: 600; }
.ranked-n { color: var(--muted); margin-right: 8px; font-weight: 400; }
.ranked-pct { display: inline-block; min-width: 36px; text-align: right; margin-left: 8px; }
.ranked-track { height: 6px; background: var(--track); border-radius: 999px; overflow: hidden; }
.ranked-fill { height: 100%; background: var(--bar); border-radius: 999px; }
.ranked-fill.top { background: var(--accent); }
</style>
