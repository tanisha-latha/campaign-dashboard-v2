<script setup lang="ts">
// "Donations over time" bar chart with a Day / Week toggle.
// Plain HTML/CSS bars; no chart library needed.
import type { DailyCount } from '~/types/dashboard'

// hasDonations: false when the whole campaign has none (vs none in this range).
const props = defineProps<{ days: DailyCount[]; rangeLabel: string; hasDonations: boolean }>()

type Mode = 'day' | 'week' | 'month'
const mode = ref<Mode>('day')
const modes: { value: Mode; label: string }[] = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
]

type Bar = { date: string; count: number; label: string; axisLabel: string }

const bars = computed<Bar[]>(() => {
  if (mode.value === 'day') {
    return props.days.map((d) => ({ date: d.date, count: d.count, label: shortDate(d.date), axisLabel: shortDate(d.date) }))
  }
  if (mode.value === 'week') {
    // Weeks of 7 days, starting from the first day shown.
    const weeks: Bar[] = []
    for (let i = 0; i < props.days.length; i += 7) {
      const chunk = props.days.slice(i, i + 7)
      const first = chunk[0]!.date
      weeks.push({
        date: first,
        count: chunk.reduce((sum, d) => sum + d.count, 0),
        label: `Week of ${shortDate(first)}`,
        axisLabel: shortDate(first),
      })
    }
    return weeks
  }
  // Calendar months.
  const months = new Map<string, Bar>()
  for (const d of props.days) {
    const key = d.date.slice(0, 7)
    const bar = months.get(key)
    if (bar) bar.count += d.count
    else months.set(key, { date: d.date, count: d.count, label: monthName(d.date, true), axisLabel: monthName(d.date) })
  }
  return [...months.values()]
})

// Few bars (months, short campaigns) get their number written on top.
const showValues = computed(() => bars.value.length <= 12)

// Round the top of the axis up to a tidy number: 0 / 20 / 40 / 60.
const axis = computed(() => {
  const max = Math.max(1, ...bars.value.map((b) => b.count))
  const rough = max / 3
  const magnitude = 10 ** Math.floor(Math.log10(rough))
  const step = ([1, 2, 5, 10].map((m) => m * magnitude).find((s) => s >= rough) ?? 10 * magnitude)
  const top = Math.ceil(max / step) * step
  const ticks: number[] = []
  for (let t = top; t >= 0; t -= step) ticks.push(t)
  return { top, ticks }
})

const total = computed(() => bars.value.reduce((sum, b) => sum + b.count, 0))

// About four date labels along the bottom (every bar when there are few).
const labelEvery = computed(() => (showValues.value ? 1 : Math.max(1, Math.ceil(bars.value.length / 4))))
function showLabel(i: number) {
  const n = bars.value.length
  if (i % labelEvery.value === 0) return n - 1 - i >= labelEvery.value / 2 || i === n - 1
  return i === n - 1
}
</script>

<template>
  <section class="card card-pad">
    <div class="chart-head">
      <div>
        <h2 class="card-title">Donations over time</h2>
        <p class="card-sub">Donations made per {{ mode }} · {{ rangeLabel }}</p>
      </div>
      <div v-if="hasDonations" class="toggle" role="group" aria-label="Group by">
        <button v-for="m in modes" :key="m.value" type="button" :aria-pressed="mode === m.value" @click="mode = m.value">
          {{ m.label }}
        </button>
      </div>
    </div>

    <EmptyState v-if="!hasDonations" title="No donations yet" text="Donations will show here when the first one comes in." />
    <EmptyState v-else-if="total === 0" title="No donations in this period" text="Try a longer date range." />
    <figure v-else class="chart" :aria-label="`Donations per ${mode}, ${formatNumber(total)} in total`">
      <div class="y-axis num" aria-hidden="true">
        <span v-for="t in axis.ticks" :key="t">{{ t }}</span>
      </div>
      <div class="plot">
        <div class="grid" aria-hidden="true">
          <span v-for="t in axis.ticks" :key="t" />
        </div>
        <div class="bars" :class="{ wide: showValues }">
          <div
            v-for="b in bars"
            :key="b.date"
            class="bar"
            :style="{ height: `${(b.count / axis.top) * 100}%` }"
            :title="`${b.label}: ${formatNumber(b.count)} donations`"
          >
            <span v-if="showValues" class="bar-value num">{{ formatNumber(b.count) }}</span>
          </div>
        </div>
        <div class="x-axis" :class="{ wide: showValues }" aria-hidden="true">
          <span v-for="(b, i) in bars" :key="b.date">{{ showLabel(i) ? b.axisLabel : '' }}</span>
        </div>
      </div>
      <table class="visually-hidden">
        <caption>Donations per {{ mode }}</caption>
        <tr v-for="b in bars" :key="b.date"><th scope="row">{{ b.label }}</th><td>{{ b.count }}</td></tr>
      </table>
    </figure>
  </section>
</template>

<style scoped>
.chart-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; margin-bottom: 16px; }
.toggle { display: inline-flex; background: var(--track); border-radius: 999px; padding: 3px; }
.toggle button { border: 0; background: none; border-radius: 999px; padding: 4px 14px; cursor: pointer; font-size: 13px; color: var(--muted); }
.toggle button[aria-pressed='true'] { background: var(--surface); color: var(--text); font-weight: 600; box-shadow: var(--shadow); }

.chart { margin: 0; display: grid; grid-template-columns: 32px 1fr; gap: 8px; }
.y-axis { display: flex; flex-direction: column; justify-content: space-between; height: 200px; font-size: 11px; color: var(--muted); text-align: right; transform: translateY(-6px); }
.plot { position: relative; }
.grid { position: absolute; inset: 0 0 auto 0; height: 200px; display: flex; flex-direction: column; justify-content: space-between; pointer-events: none; }
.grid span { border-top: 1px solid var(--border); }
.bars { position: relative; height: 200px; display: flex; align-items: flex-end; gap: 4px; }
.bar { position: relative; flex: 1; min-width: 2px; background: var(--bar); border-radius: 2px 2px 0 0; transition: opacity 0.15s; }
.bar:hover { opacity: 0.75; }
.bar-value { position: absolute; bottom: 100%; left: 0; right: 0; text-align: center; font-size: 11px; color: var(--muted); padding-bottom: 3px; }
.x-axis { display: flex; gap: 4px; margin-top: 6px; font-size: 11px; color: var(--muted); }
.x-axis span { flex: 1; min-width: 2px; white-space: nowrap; overflow: visible; }
/* Few bars: spread them out with wider gaps, labels centred under each. */
.bars.wide, .x-axis.wide { gap: 6%; padding: 0 3%; }
.x-axis.wide span { text-align: center; }
</style>
