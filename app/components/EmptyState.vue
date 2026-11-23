<script setup lang="ts">
// "Nothing here yet" message used inside cards (mockup: zero-donations state).
defineProps<{ title: string; text: string }>()
</script>

<template>
  <div class="empty">
    <AppIcon name="inbox" :size="26" />
    <p class="empty-title">{{ title }}</p>
    <p class="empty-text">{{ text }}</p>
  </div>
</template>

<style scoped>
.empty { text-align: center; padding: 32px 12px; color: var(--muted); }
.empty-title { color: var(--text); font-size: 19px; font-weight: 600; margin-top: 8px; }
.empty-text { margin-top: 6px; }
</style>
