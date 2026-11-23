<script setup lang="ts">
// Raised vs goal. Over 100% turns green with a check, like the mockup.
const props = defineProps<{ raised: number; goal: number | null }>()

const pct = computed(() => (props.goal ? percent(props.raised, props.goal) : null))
</script>

<template>
  <span v-if="pct === null" class="progress-none">No goal set</span>
  <span v-else class="progress">
    <span
      class="progress-track"
      role="progressbar"
      :aria-valuenow="pct"
      aria-valuemin="0"
      aria-valuemax="100"
      :aria-label="`${pct}% of goal`"
    >
      <span class="progress-fill" :style="{ width: `${Math.min(pct, 100)}%` }" />
    </span>
    <span class="progress-label num" :class="{ over: pct >= 100 }">
      <AppIcon v-if="pct >= 100" name="check" :size="12" />{{ pct }}%
    </span>
  </span>
</template>
