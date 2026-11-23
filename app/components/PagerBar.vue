<script setup lang="ts">
// "Showing 1–10 of 248 campaigns" + page buttons (desktop) or
// Previous/Next page buttons (phones).
const props = defineProps<{ pageCount: number; total: number; pageSize: number; noun: string }>()
const page = defineModel<number>({ required: true })

const from = computed(() => (props.total === 0 ? 0 : (page.value - 1) * props.pageSize + 1))
const to = computed(() => Math.min(page.value * props.pageSize, props.total))

// 1 2 3 … 25 — first, last, and the pages around the current one.
const buttons = computed(() => {
  const n = props.pageCount
  const current = page.value
  const wanted = new Set([1, 2, n, current - 1, current, current + 1].filter((p) => p >= 1 && p <= n))
  if (current <= 3) wanted.add(3)
  const sorted = [...wanted].sort((a, b) => a - b)
  const result: Array<number | 'gap'> = []
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1]! > 1) result.push('gap')
    result.push(p)
  })
  return result
})

function go(p: number) {
  page.value = Math.min(Math.max(1, p), props.pageCount)
}
</script>

<template>
  <div class="table-foot">
    <span class="num">Showing {{ formatNumber(from) }}–{{ formatNumber(to) }} of {{ formatNumber(total) }} {{ noun }}</span>
    <nav class="pager" aria-label="Pagination">
      <button type="button" :disabled="page <= 1" @click="go(page - 1)">Previous</button>
      <template v-for="(b, i) in buttons" :key="i">
        <span v-if="b === 'gap'" class="gap">…</span>
        <button v-else type="button" :aria-current="b === page ? 'page' : undefined" @click="go(b)">{{ b }}</button>
      </template>
      <button type="button" :disabled="page >= pageCount" @click="go(page + 1)">Next</button>
    </nav>
    <!-- Optional extra text on the right, e.g. "Export includes all ..." -->
    <slot />
  </div>
  <div class="pager-mobile" style="gap: 8px">
    <button v-if="page > 1" type="button" class="btn" @click="go(page - 1)">Previous</button>
    <button type="button" class="btn" :disabled="page >= pageCount" style="color: var(--accent); border-color: var(--accent)" @click="go(page + 1)">
      Next page
    </button>
  </div>
</template>
