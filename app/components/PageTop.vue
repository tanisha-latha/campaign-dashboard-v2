<script setup lang="ts">
// Breadcrumbs on the left, "Last updated ..." + refresh on the right.
defineProps<{ loadedAt: number | null; refreshing?: boolean }>()
defineEmits<{ refresh: [] }>()
</script>

<template>
  <div class="page-top">
    <nav class="breadcrumbs" aria-label="Breadcrumb">
      <slot />
    </nav>
    <span class="breadcrumbs">
      <button
        class="icon-btn"
        type="button"
        :disabled="refreshing || !loadedAt"
        aria-label="Refresh data"
        title="Refresh data"
        @click="$emit('refresh')"
      >
        <AppIcon name="refresh" :size="14" />
      </button>
      Last updated
      <!-- Clock time is drawn by the browser only (see dateTime in utils/format.ts). -->
      <ClientOnly fallback="—">{{ loadedAt ? dateTime(loadedAt) : '—' }}</ClientOnly>
    </span>
  </div>
</template>
