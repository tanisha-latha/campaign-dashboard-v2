<script setup lang="ts">
// A number card. Put custom content in the default slot to replace the
// value (e.g. "Not connected" / "Unavailable").
defineProps<{ label: string; value?: string; note?: string }>()
</script>

<template>
  <div class="card card-pad">
    <p class="stat-label">{{ label }}</p>
    <p class="stat-value num"><slot>{{ value }}</slot></p>
    <p v-if="note" class="stat-note">{{ note }}</p>
  </div>
</template>
