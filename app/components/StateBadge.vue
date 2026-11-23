<script setup lang="ts">
import type { CampaignState } from '~/types/dashboard'

defineProps<{ state: CampaignState }>()

const labels: Record<CampaignState, string> = { live: 'Live', demo: 'Demo', ended: 'Ended' }
</script>

<template>
  <span class="badge" :class="`badge-${state}`">
    <AppIcon v-if="state === 'demo'" name="flask" :size="12" />
    {{ labels[state] }}
  </span>
</template>
