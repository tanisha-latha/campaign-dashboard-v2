<script setup lang="ts">
// Internal donors list (mockup: "Donor view (internal only)" + phone version).
// Shows names and emails. In the real version the back-end must check the
// viewer is allowed to see this; hiding the button is not enough.
import type { Donor } from '~/types/dashboard'

const PAGE_SIZE = 8

const route = useRoute()
const id = computed(() => String(route.params.id))
const api = useDashboardApi()
const { useMockData } = useRuntimeConfig().public

const [{ data: campaign, error: campaignError }, { data: donors, error: donorsError, status, refresh }] =
  await Promise.all([
    useAsyncData(() => `campaign:${id.value}`, () => api.getCampaign(id.value)),
    useAsyncData(() => `donors:${id.value}`, () => api.listDonors(id.value)),
  ])
const failed = campaignError.value ?? donorsError.value
if (failed) {
  throw createError({
    statusCode: failed.statusCode ?? 500,
    statusMessage: failed.statusMessage || 'Could not load donors.',
    fatal: true,
  })
}

const loadedAt = useState(`loaded-donors:${id.value}`, () => Date.now())
async function reload() {
  await refresh()
  loadedAt.value = Date.now()
}

useHead({ title: () => `Donors · ${campaign.value?.title ?? ''}` })

// ----- search, sort, pages -----
type SortKey = 'name' | 'email' | 'amount' | 'donatedAt' | 'source'
const search = ref('')
const sortKey = ref<SortKey>('donatedAt')
const sortDir = ref<'asc' | 'desc'>('desc')
const page = ref(1)

const fullName = (d: Donor) => `${d.firstName} ${d.lastName}`

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  const list = donors.value ?? []
  return q ? list.filter((d) => fullName(d).toLowerCase().includes(q) || d.email.toLowerCase().includes(q)) : list
})

const sorted = computed(() => {
  const valueOf = (d: Donor): string | number =>
    sortKey.value === 'name' ? fullName(d).toLowerCase()
    : sortKey.value === 'amount' ? d.amount
    : sortKey.value === 'donatedAt' ? d.donatedAt
    : sortKey.value === 'email' ? d.email.toLowerCase()
    : d.source.toLowerCase()
  const dir = sortDir.value === 'asc' ? 1 : -1
  return [...filtered.value].sort((a, b) => {
    const va = valueOf(a)
    const vb = valueOf(b)
    return (va < vb ? -1 : va > vb ? 1 : 0) * dir
  })
})

const pageCount = computed(() => Math.max(1, Math.ceil(sorted.value.length / PAGE_SIZE)))
const pageItems = computed(() => sorted.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE))
watch([search, sortKey, sortDir], () => { page.value = 1 })

function sortBy(key: SortKey) {
  if (sortKey.value === key) {
    sortDir.value = sortDir.value === 'asc' ? 'desc' : 'asc'
  } else {
    sortKey.value = key
    sortDir.value = key === 'amount' || key === 'donatedAt' ? 'desc' : 'asc'
  }
}
const ariaSort = (key: SortKey) =>
  sortKey.value !== key ? 'none' : sortDir.value === 'asc' ? 'ascending' : 'descending'

const columns: { key: SortKey; label: string; right?: boolean }[] = [
  { key: 'name', label: 'Donor' },
  { key: 'email', label: 'Email' },
  { key: 'amount', label: 'Amount', right: true },
  { key: 'donatedAt', label: 'Date' },
  { key: 'source', label: 'Source' },
]

// ----- export (all donors, not just the current page or search) -----
function csvCell(value: string | number) {
  let text = String(value)
  // Stop spreadsheet apps from running cell text as a formula.
  if (/^[=+\-@]/.test(text)) text = `'${text}`
  return `"${text.replace(/"/g, '""')}"`
}

function exportCsv() {
  const rows = [
    ['First name', 'Last name', 'Email', 'Amount', 'Date', 'Source', 'Survey'],
    ...(donors.value ?? []).map((d) => [
      d.firstName, d.lastName, d.email, d.amount, d.donatedAt.slice(0, 10), d.source,
      d.surveyAnswered ? 'Answered' : 'Skipped',
    ]),
  ]
  const csv = rows.map((r) => r.map(csvCell).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `${campaign.value?.url.split('.')[0] ?? 'campaign'}-donors.csv`
  link.click()
  URL.revokeObjectURL(url)
}
</script>

<template>
  <div v-if="campaign && donors" class="internal">
    <div class="page">
      <PageTop :loaded-at="loadedAt" :refreshing="status === 'pending'" @refresh="reload">
        <NuxtLink to="/">Campaigns</NuxtLink>
        <span class="sep">›</span>
        <NuxtLink :to="`/campaigns/${campaign.id}`">{{ campaign.title }}</NuxtLink>
        <span class="sep">›</span>
        <span class="here">Donors</span>
      </PageTop>

      <div class="banner" role="note">
        <AppIcon name="lock" />
        <span class="badge badge-internal">Internal only</span>
        <span>This page shows names and email addresses. Do not share it.</span>
      </div>

      <h1 class="page-title">Donors</h1>
      <p class="page-sub">
        {{ campaign.title }} · {{ campaign.companyName }} · {{ formatNumber(donors.length) }} donations<template v-if="useMockData"> · Sample data</template>
      </p>

      <div class="toolbar" style="margin-top: 20px">
        <label class="search">
          <span class="visually-hidden">Search donors</span>
          <AppIcon name="search" />
          <input v-model="search" type="search" placeholder="Search by name or email">
        </label>
        <button class="btn btn-primary export" type="button" :disabled="!donors.length" @click="exportCsv">
          <AppIcon name="download" /> Export to spreadsheet
        </button>
      </div>

      <div v-if="!donors.length" class="card notice">No donations yet.</div>
      <div v-else-if="!sorted.length" class="card notice">
        <p>No donors match "{{ search }}".</p>
        <button class="btn" type="button" @click="search = ''">Clear search</button>
      </div>

      <template v-else>
        <!-- Desktop: table -->
        <div class="card table-card dashed desktop-only">
          <div class="table-scroll">
            <table>
              <thead>
                <tr>
                  <th v-for="col in columns" :key="col.key" :class="{ right: col.right }" :aria-sort="ariaSort(col.key)">
                    <button class="sort-btn" type="button" :data-active="sortKey === col.key" @click="sortBy(col.key)">
                      {{ col.label }} <AppIcon name="sort" :size="12" />
                    </button>
                  </th>
                  <th>Survey</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="d in pageItems" :key="d.donationId">
                  <td class="cell-strong">{{ fullName(d) }}</td>
                  <td>{{ d.email }}</td>
                  <td class="right num cell-strong">{{ formatMoney(d.amount) }}</td>
                  <td class="muted">{{ shortDate(d.donatedAt) }}</td>
                  <td>{{ d.source }}</td>
                  <td>
                    <span v-if="d.surveyAnswered" class="answered"><AppIcon name="check" :size="14" /> Answered</span>
                    <span v-else class="muted">Skipped</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <PagerBar v-model="page" :page-count="pageCount" :total="sorted.length" :page-size="PAGE_SIZE" noun="donors">
            <span>Export includes all {{ formatNumber(donors.length) }} donors</span>
          </PagerBar>
        </div>

        <!-- Phones: cards -->
        <div class="mobile-list dashed-box">
          <div v-for="d in pageItems" :key="d.donationId" class="card m-card">
            <div class="m-row">
              <strong>{{ fullName(d) }}</strong>
              <strong class="num">{{ formatMoney(d.amount) }}</strong>
            </div>
            <p class="muted" style="font-size: 13px">{{ d.email }}</p>
            <p class="m-line">
              <span class="muted">{{ shortDate(d.donatedAt) }}</span>
              <span class="muted">{{ d.source }}</span>
              <span v-if="d.surveyAnswered" class="answered"><AppIcon name="check" :size="12" /> Survey: answered</span>
              <span v-else class="muted">Survey: skipped</span>
            </p>
          </div>
          <p class="muted" style="text-align: center; margin-top: 12px; font-size: 12px">
            Showing {{ (page - 1) * PAGE_SIZE + 1 }}–{{ Math.min(page * PAGE_SIZE, sorted.length) }} of {{ formatNumber(sorted.length) }} donors
          </p>
        </div>
        <div class="pager-mobile" style="gap: 8px">
          <button v-if="page > 1" type="button" class="btn" @click="page--">Previous</button>
          <button type="button" class="btn" :disabled="page >= pageCount" style="color: var(--accent); border-color: var(--accent)" @click="page++">Next page</button>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.banner {
  display: flex; align-items: center; gap: 10px; flex-wrap: wrap;
  background: #1d1d1f; color: #fff; border-radius: var(--radius-sm); padding: 12px 16px; margin-bottom: 22px;
}
.export { flex: 0 0 auto; }
.dashed { border: 2px dashed var(--internal-border); }
.answered { color: var(--good); font-weight: 600; display: inline-flex; align-items: center; gap: 4px; }
.m-line { display: flex; flex-wrap: wrap; gap: 10px; font-size: 12px; margin-top: 8px; }

@media (max-width: 820px) {
  .export { width: 100%; }
  .dashed-box { border: 2px dashed var(--internal-border); border-radius: var(--radius); padding: 12px; }
}
</style>
