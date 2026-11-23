<script setup lang="ts">
// One campaign (mockup: "Campaign detail" + phone version, plus the demo,
// no-donations, loading, analytics "Not connected" and "Unavailable" states).
const DAY = 86_400_000

const route = useRoute()
const id = computed(() => String(route.params.id))
const api = useDashboardApi()

// On the server, an unknown campaign gets a real 404 status (not 200).
const event = import.meta.server ? useRequestEvent() : undefined

// When the data was loaded. useState passes the server's value to the
// browser, so both show the same "Last updated" time.
const loadedAt = useState<number | null>(`loaded:${id.value}`, () => null)

// lazy: show the loading placeholder instead of waiting before navigating.
const { data: campaign, error, status, refresh } = useAsyncData(
  () => `campaign:${id.value}`,
  async () => {
    try {
      const result = await api.getCampaign(id.value)
      loadedAt.value = Date.now()
      return result
    } catch (err) {
      if (event && (err as { statusCode?: number }).statusCode === 404) setResponseStatus(event, 404)
      throw err
    }
  },
  { lazy: true },
)

useHead({ title: () => campaign.value?.title ?? 'Campaign' })

const notFound = computed(() => error.value?.statusCode === 404)

// ----- date range (changes the chart) -----
type Range = 'all' | '30' | '7'
const range = ref<Range>('all')
const rangeOptions: { value: Range; label: string }[] = [
  { value: 'all', label: 'Full campaign life' },
  { value: '30', label: 'Last 30 days' },
  { value: '7', label: 'Last 7 days' },
]
const daysInRange = computed(() => {
  const days = campaign.value?.donationsByDay ?? []
  return range.value === 'all' ? days : days.slice(-Number(range.value))
})
const rangeLabel = computed(() => rangeOptions.find((o) => o.value === range.value)!.label)
const rangeDates = computed(() => {
  const days = daysInRange.value
  return days.length ? dateRange(days[0]!.date, days[days.length - 1]!.date) : ''
})

// ----- numbers derived from the campaign -----
const c = computed(() => campaign.value!)
const hasDonations = computed(() => c.value.donationCount > 0)
const pctOfGoal = computed(() => (c.value.goal ? percent(c.value.totalRaised, c.value.goal) : null))

// "Oct 22 – Dec 15, 2026 · 25 days left"
const schedule = computed(() => {
  if (!c.value.endDate) return `Started ${shortDate(c.value.startDate)}, ${yearOf(c.value.startDate)}`
  const dates = dateRange(c.value.startDate, c.value.endDate)
  if (c.value.state === 'ended') return `${dates} · Ended`
  const daysLeft = Math.ceil((Date.parse(c.value.endDate) - Date.now()) / DAY)
  if (daysLeft <= 0) return `${dates} · Ends today`
  return `${dates} · ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left`
})

const averageDonation = computed(() =>
  hasDonations.value ? formatMoney(c.value.totalRaised / c.value.donationCount) : '—',
)
const sourceItems = computed(() => c.value.sources.map((s) => ({ label: s.source, count: s.count })))
const topSource = computed(() => (hasDonations.value ? c.value.sources.find((s) => s.count > 0) ?? null : null))

const analytics = computed(() => c.value.analytics)
const conversion = computed(() => {
  const a = analytics.value
  return a.status === 'connected' && a.pageViews > 0
    ? `${((100 * c.value.donationCount) / a.pageViews).toFixed(1)}%`
    : '—'
})

// ----- survey: preview (top 3 answers of the first question) or everything -----
const showAllAnswers = ref(false)
const surveyResponses = computed(() => c.value.survey[0]?.responses ?? 0)
const surveyShown = computed(() => {
  const sorted = c.value.survey.map((q) => ({ ...q, answers: [...q.answers].sort((a, b) => b.count - a.count) }))
  if (showAllAnswers.value) return sorted
  const first = sorted[0]
  return first ? [{ ...first, answers: first.answers.slice(0, 3) }] : []
})

// ----- copy campaign URL -----
const copied = ref<'idle' | 'copied' | 'failed'>('idle')
async function copyUrl() {
  try {
    await navigator.clipboard.writeText(`https://${c.value.url}`)
    copied.value = 'copied'
  } catch {
    copied.value = 'failed'
  }
  setTimeout(() => { copied.value = 'idle' }, 2000)
}
const copyLabel = computed(() =>
  copied.value === 'copied' ? 'Copied!' : copied.value === 'failed' ? "Couldn't copy" : 'Copy campaign URL',
)

async function reload() {
  await refresh()
}
</script>

<template>
  <div class="page">
    <PageTop :loaded-at="campaign ? loadedAt : null" :refreshing="status === 'pending'" @refresh="reload">
      <NuxtLink to="/">Campaigns</NuxtLink>
      <span class="sep">›</span>
      <span class="here">{{ campaign?.title ?? 'Campaign' }}</span>
    </PageTop>

    <div v-if="error" class="card notice" :class="{ error: !notFound }" role="alert">
      <h1 class="page-title" style="color: var(--text)">{{ notFound ? 'Campaign not found' : "Couldn't load this campaign" }}</h1>
      <p class="page-sub">{{ notFound ? 'It may have been removed, or the link is wrong.' : error.message }}</p>
      <NuxtLink v-if="notFound" to="/" class="btn">Back to campaigns</NuxtLink>
      <button v-else class="btn" type="button" @click="reload">Try again</button>
    </div>

    <DetailSkeleton v-else-if="!campaign" />

    <template v-else>
      <!-- Header -->
      <section class="card card-pad head">
        <div class="head-main">
          <div class="head-title-row">
            <h1 class="page-title">{{ c.title }}</h1>
            <StateBadge :state="c.state" />
          </div>
          <p class="head-client">{{ c.companyName }} <span class="tag">{{ c.giveawayType }}</span></p>
          <p class="muted head-dates">{{ schedule }}</p>
        </div>
        <div class="head-actions">
          <button class="btn" type="button" aria-live="polite" @click="copyUrl">
            <AppIcon :name="copied === 'copied' ? 'check' : 'link'" :size="14" /> {{ copyLabel }}
          </button>
          <NuxtLink :to="`/campaigns/${c.id}/donors`" class="btn">
            <AppIcon name="lock" :size="14" /> View donors <span class="badge badge-internal">Internal</span>
          </NuxtLink>
        </div>
        <div class="head-money">
          <p>
            <strong class="head-raised num">{{ formatMoney(c.totalRaised) }}</strong>
            <span v-if="c.goal" class="muted"> of {{ formatMoney(c.goal) }} goal</span>
            <span v-else class="muted"> · no goal set</span>
          </p>
          <strong v-if="pctOfGoal !== null" class="head-pct num">{{ pctOfGoal }}%</strong>
        </div>
        <div v-if="pctOfGoal !== null" class="progress-track head-track" role="progressbar" :aria-valuenow="pctOfGoal" aria-valuemin="0" aria-valuemax="100" aria-label="Progress to goal">
          <span class="progress-fill" :style="{ width: `${Math.min(pctOfGoal, 100)}%` }" />
        </div>
      </section>

      <p v-if="c.state === 'demo'" class="alert" role="note">
        <AppIcon name="flask" /> Demo campaign. These numbers are test data, not real results.
      </p>
      <p v-if="analytics.status === 'unavailable'" class="alert" role="status">
        <AppIcon name="warning" /> Page views and conversion are unavailable right now. Everything else is up to date.
      </p>

      <div class="detail-grid">
        <!-- Main column -->
        <div class="stats two a-stats">
          <StatCard label="Donations made" :value="formatNumber(c.donationCount)" :note="hasDonations ? 'All time' : 'No donations yet'" />
          <StatCard
            label="Total raised"
            :value="formatMoney(c.totalRaised)"
            :note="c.goal ? `of ${formatMoney(c.goal)} goal · ${pctOfGoal}%` : 'No goal set'"
          />
          <StatCard
            class="mobile-only"
            label="Top traffic source"
            :value="topSource ? topSource.source : '—'"
            :note="topSource ? `${percent(topSource.count, c.donationCount)}% of donations` : 'No donations yet'"
          />
        </div>

        <div class="range a-range">
          <label for="range" class="muted">Date range</label>
          <span class="range-select">
            <AppIcon name="calendar" :size="14" />
            <select id="range" v-model="range" class="select">
              <option v-for="o in rangeOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
            </select>
          </span>
          <span class="muted range-dates">{{ rangeDates }}</span>
        </div>

        <p class="section-label mobile-only a-l1"><span>1</span> Reach</p>
        <p class="section-label mobile-only a-l2"><span>2</span> Participation</p>

        <DonationsChart class="a-chart" :days="daysInRange" :range-label="rangeLabel" :has-donations="hasDonations" />

        <p class="section-label mobile-only a-l3"><span>3</span> Impact</p>

        <section class="card card-pad a-recent">
          <h2 class="card-title">Recent donations</h2>
          <p class="card-sub">Latest 5 · No names shown here · Source: campaign database</p>
          <EmptyState v-if="!c.recentDonations.length" title="No donations yet" text="The latest donations will show here." />
          <template v-else>
            <ul class="recent">
              <li v-for="(d, i) in c.recentDonations" :key="i">
                <strong class="num">{{ formatMoney(d.amount) }}</strong>
                <span>{{ d.source }}</span>
                <span class="muted">{{ timeAgo(d.donatedAt) }}</span>
              </li>
            </ul>
            <NuxtLink :to="`/campaigns/${c.id}/donors`" class="link-more">
              View all donations <AppIcon name="chevron-right" :size="14" />
            </NuxtLink>
          </template>
        </section>

        <section class="card card-pad a-survey">
          <h2 class="card-title">What participants answered</h2>
          <p class="card-sub">
            {{ showAllAnswers ? 'All answers' : 'Preview · top answers' }} · {{ formatNumber(surveyResponses) }} responses · Source: campaign database
          </p>
          <EmptyState v-if="!surveyResponses" title="No responses yet" text="Answers appear after participants finish the questionnaire." />
          <template v-else>
            <div v-for="q in surveyShown" :key="q.question" class="question">
              <h3>{{ q.question }}</h3>
              <RankedBars :items="q.answers" :total="q.responses" />
            </div>
            <button class="link-more" type="button" :aria-expanded="showAllAnswers" @click="showAllAnswers = !showAllAnswers">
              {{ showAllAnswers ? 'Show top answers only' : 'View all answers' }}
              <AppIcon name="chevron-right" :size="14" :style="{ transform: showAllAnswers ? 'rotate(-90deg)' : 'rotate(90deg)' }" />
            </button>
          </template>
        </section>

        <!-- Side column (on phones these cards slot in between the others) -->
        <div class="side">
          <section class="card card-pad a-sources">
            <h2 class="card-title">Where donations came from</h2>
            <p class="card-sub">Ranked by share of {{ formatNumber(c.donationCount) }} donations · Source: campaign database</p>
            <EmptyState v-if="!hasDonations" title="No sources yet" text="Sources appear after the first donation." />
            <RankedBars v-else style="margin-top: 14px" :items="sourceItems" :total="c.donationCount" ranked />
          </section>

          <StatCard class="a-avg" label="Average donation" :value="averageDonation" :note="hasDonations ? 'Per donation · All time' : 'No donations yet'" />

          <div class="reach a-reach">
            <StatCard v-if="analytics.status === 'connected'" label="Page views" :value="formatNumber(analytics.pageViews)" note="Google Analytics · Full campaign life" />
            <StatCard v-else-if="analytics.status === 'not_connected'" label="Page views" note="Analytics isn't set up for this campaign.">
              <span class="state-value"><AppIcon name="plug" :size="20" /> Not connected</span>
            </StatCard>
            <StatCard v-else label="Page views" note="Google Analytics can't be reached. Try again later.">
              <span class="state-value warn"><AppIcon name="warning" :size="20" /> Unavailable</span>
            </StatCard>

            <StatCard
              v-if="analytics.status === 'connected'"
              label="Views to donations"
              :value="conversion"
              :note="hasDonations ? 'Share of views that became a donation' : 'No donations yet'"
            />
            <StatCard v-else-if="analytics.status === 'not_connected'" label="Views to donations" note="Analytics isn't set up for this campaign.">
              <span class="state-value"><AppIcon name="plug" :size="20" /> Not connected</span>
            </StatCard>
            <StatCard v-else label="Views to donations" note="Google Analytics can't be reached. Try again later.">
              <span class="state-value warn"><AppIcon name="warning" :size="20" /> Unavailable</span>
            </StatCard>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
/* ----- header ----- */
.head {
  margin-bottom: 16px;
  display: grid; grid-template-columns: 1fr auto; column-gap: 16px;
}
.head-main { grid-column: 1; }
.head-actions { grid-column: 2; display: flex; gap: 8px; align-items: flex-start; flex-wrap: wrap; justify-content: flex-end; }
.head-money, .head-track { grid-column: 1 / -1; }
.head-title-row { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.head-client { margin-top: 6px; display: flex; gap: 8px; align-items: center; font-weight: 500; }
.head-dates { margin-top: 6px; }
.head-money { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; margin: 16px 0 8px; }
.head-raised { font-size: 32px; letter-spacing: -0.02em; }
.head-pct { font-size: 24px; }
.head-track { display: block; height: 10px; }

/* ----- body grid: main column + side column ----- */
.detail-grid { display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 16px; align-items: start; }
.detail-grid > :not(.side) { grid-column: 1; }
.side { grid-column: 2; grid-row: 1 / span 5; display: grid; gap: 16px; }
.reach { display: grid; gap: 16px; }
.stats.two { grid-template-columns: 1fr 1fr; margin: 0; }
.mobile-only { display: none; }

.range { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; font-size: 13px; }
.range-select { position: relative; display: inline-flex; align-items: center; }
.range-select svg { position: absolute; left: 10px; color: var(--muted); pointer-events: none; }
.range-select .select { padding-left: 30px; font-weight: 500; }

.recent { list-style: none; padding: 0; margin: 12px 0 0; }
.recent li { display: grid; grid-template-columns: 68px 1fr auto; gap: 8px; padding: 10px 0; border-bottom: 1px solid var(--border); }
.recent .muted { font-size: 12px; }

.question { margin-top: 20px; }
.question h3 { font-size: 14px; font-weight: 600; margin-bottom: 10px; }

.state-value { display: inline-flex; align-items: center; gap: 8px; font-size: 22px; color: var(--muted); }
.state-value.warn { color: #8a6100; }

.section-label { font-size: 11px; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: var(--muted); margin-top: 6px; }
.section-label span { margin-right: 6px; }

/* ----- phones ----- */
@media (max-width: 820px) {
  .head { grid-template-columns: 1fr; }
  .head-main, .head-actions { grid-column: 1; }
  .head-title-row { justify-content: space-between; flex-wrap: nowrap; }
  .head-title-row .page-title { font-size: 22px; }
  .head-actions { order: 3; flex-direction: column; align-items: stretch; margin-top: 14px; }
  .head-money { order: 1; margin-top: 12px; }
  .head-track { order: 2; }
  .head-raised { font-size: 26px; }
  .head-pct { font-size: 20px; }

  .detail-grid { grid-template-columns: 1fr; gap: 12px; }
  .detail-grid > * { grid-column: 1 !important; }
  .side { display: contents; }
  .mobile-only { display: block; }
  .stats.two { grid-template-columns: 1fr 1fr; gap: 12px; }
  .stats.two > :first-child { grid-column: auto; }
  .stats.two > :nth-child(2) { order: -1; grid-column: 1 / -1; }
  .range { flex-direction: column; align-items: stretch; gap: 6px; }
  .range-select .select { width: 100%; }
  .reach { grid-template-columns: 1fr 1fr; gap: 12px; }

  /* Phone order: stats, range, 1 Reach, 2 Participation, 3 Impact */
  .a-stats { order: 1; } .a-range { order: 2; }
  .a-l1 { order: 3; } .a-reach { order: 4; }
  .a-l2 { order: 5; } .a-chart { order: 6; } .a-sources { order: 7; } .a-avg { order: 8; }
  .a-l3 { order: 9; } .a-recent { order: 10; } .a-survey { order: 11; }
}
</style>
