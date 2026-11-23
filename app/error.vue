<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()
const notFound = computed(() => props.error.statusCode === 404)
</script>

<template>
  <NuxtLayout>
    <div class="page">
      <div class="card notice" :class="{ error: !notFound }">
        <h1 class="page-title" style="color: var(--text)">{{ notFound ? 'Not found' : 'Something went wrong' }}</h1>
        <p class="page-sub">{{ error.statusMessage || error.message }}</p>
        <button class="btn" type="button" @click="clearError({ redirect: '/' })">Back to campaigns</button>
      </div>
    </div>
  </NuxtLayout>
</template>
