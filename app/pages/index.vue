<script setup lang="ts">
// Campaign list (mockup: "1200 — Campaign list" + the phone version).
import { PAGE_SIZE, type SortKey } from '~/stores/campaigns'

useHead({ title: 'Campaigns' })

const { useMockData } = useRuntimeConfig().public
const store = useCampaignsStore()
const {
  campaigns, overview, loading, error, loadedAt,
  search, stateFilter, client, sortKey, sortDir, page,
  clients, sorted, pageCount, pageItems,
} = storeToRefs(store)

// Load once during the server render; Pinia hands the result to the browser.
await callOnce('campaigns', () => store.load())

const columns: { key: Exclude<SortKey, 'default'>; label: string; right?: boolean }[] = [
  { key: 'title', label: 'Campaign' },
  { key: 'companyName', label: 'Client' },
  { key: 'state', label: 'State' },
  { key: 'donationCount', label: 'Donations', right: true },
  { key: 'totalRaised', label: 'Raised', right: true },
  { key: 'progress', label: 'Progress' },
  { key: 'lastDonationAt', label: 'Last donation', right: true },
]

const ariaSort = (key: SortKey) =>
  sortKey.value !== key ? 'none' : sortDir.value === 'asc' ? 'ascending' : 'descending'

function clearFilters() {
  search.value = ''
  stateFilter.value = 'all'
  client.value = 'all'
}
</script>

<template>
  <div class="page">
    <PageTop :loaded-at="loadedAt" :refreshing="loading" @refresh="store.load()">
      <span class="here">Campaigns</span>
    </PageTop>

    <h1 class="page-title">Campaigns</h1>
    <p class="page-sub">All giveaway campaigns<template v-if="useMockData"> · Sample data</template></p>

    <div v-if="error && !campaigns.length" class="card notice error" role="alert">
      <p>Couldn't load campaigns: {{ error }}</p>
      <button class="btn" type="button" @click="store.load()">Try again</button>
    </div>

    <template v-else>
      <div v-if="overview" class="stats">
        <StatCard label="Live campaigns" :value="formatNumber(overview.liveCampaigns)" note="Right now" />
        <StatCard label="Total donations" :value="formatNumber(overview.totalDonations)" note="All campaigns, all time" />
        <StatCard class="stat-raised" label="Total raised" :value="formatMoney(overview.totalRaised)" note="All campaigns, all time" />
      </div>

      <div class="toolbar">
        <label class="search">
          <span class="visually-hidden">Search campaigns</span>
          <AppIcon name="search" />
          <input v-model="search" type="search" placeholder="Search by campaign or client">
        </label>
        <div class="toolbar" style="margin: 0" role="group" aria-label="Filter by state">
          <button class="chip" type="button" :aria-pressed="stateFilter === 'all'" @click="stateFilter = 'all'">All</button>
          <button class="chip" type="button" :aria-pressed="stateFilter === 'live'" @click="stateFilter = 'live'">
            <AppIcon v-if="stateFilter === 'live'" name="check" :size="14" />Live
          </button>
          <button class="chip" type="button" :aria-pressed="stateFilter === 'demo'" @click="stateFilter = 'demo'">
            <AppIcon v-if="stateFilter === 'demo'" name="check" :size="14" />Demo
          </button>
          <label>
            <span class="visually-hidden">Client</span>
            <select v-model="client" class="select">
              <option value="all">All clients</option>
              <option v-for="c in clients" :key="c" :value="c">{{ c }}</option>
            </select>
          </label>
        </div>
      </div>
      <p v-if="sortKey === 'default'" class="sort-note muted">Sorted: Live first, then latest activity</p>

      <div v-if="!sorted.length" class="card notice">
        <p>No campaigns match your search and filters.</p>
        <button class="btn" type="button" @click="clearFilters">Clear filters</button>
      </div>

      <template v-else>
        <!-- Desktop: table -->
        <div class="card table-card desktop-only">
          <div class="table-scroll">
            <table>
              <thead>
                <tr>
                  <th v-for="col in columns" :key="col.key" :class="{ right: col.right }" :aria-sort="ariaSort(col.key)">
                    <button class="sort-btn" type="button" :data-active="sortKey === col.key" @click="store.sortBy(col.key)">
                      {{ col.label }} <AppIcon name="sort" :size="12" />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="c in pageItems" :key="c.id" class="clickable" @click="navigateTo(`/campaigns/${c.id}`)">
                  <td class="cell-strong"><NuxtLink :to="`/campaigns/${c.id}`" @click.stop>{{ c.title }}</NuxtLink></td>
                  <td>{{ c.companyName }}</td>
                  <td><StateBadge :state="c.state" /></td>
                  <td class="right num">{{ formatNumber(c.donationCount) }}</td>
                  <td class="right num">{{ formatMoney(c.totalRaised) }}</td>
                  <td><ProgressBar :raised="c.totalRaised" :goal="c.goal" /></td>
                  <td class="right muted">{{ timeAgo(c.lastDonationAt) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <PagerBar v-model="page" :page-count="pageCount" :total="sorted.length" :page-size="PAGE_SIZE" noun="campaigns" />
        </div>

        <!-- Phones: cards -->
        <div class="mobile-list">
          <NuxtLink v-for="c in pageItems" :key="c.id" :to="`/campaigns/${c.id}`" class="card m-card">
            <div class="m-row">
              <div>
                <p class="cell-strong">{{ c.title }}</p>
                <p class="muted" style="font-size: 12px">{{ c.companyName }}</p>
              </div>
              <StateBadge :state="c.state" />
            </div>
            <div style="margin-top: 10px"><ProgressBar :raised="c.totalRaised" :goal="c.goal" /></div>
            <dl class="m-meta">
              <div><dt>Donations</dt><dd class="num">{{ formatNumber(c.donationCount) }}</dd></div>
              <div><dt>Raised</dt><dd class="num">{{ formatMoney(c.totalRaised) }}</dd></div>
              <div><dt>Last donation</dt><dd>{{ timeAgo(c.lastDonationAt) }}</dd></div>
            </dl>
          </NuxtLink>
          <p class="muted" style="text-align: center; margin-top: 14px; font-size: 12px">
            Showing {{ (page - 1) * PAGE_SIZE + 1 }}–{{ Math.min(page * PAGE_SIZE, sorted.length) }} of {{ formatNumber(sorted.length) }} campaigns
          </p>
          <div class="pager-mobile" style="gap: 8px">
            <button v-if="page > 1" type="button" class="btn" @click="page--">Previous</button>
            <button type="button" class="btn" :disabled="page >= pageCount" style="color: var(--accent); border-color: var(--accent)" @click="page++">Next page</button>
          </div>
        </div>
      </template>
    </template>
  </div>
</template>

<style scoped>
.sort-note { display: none; font-size: 12px; margin: -4px 0 12px; }
@media (max-width: 820px) {
  .sort-note { display: block; }
  .stat-raised { order: -1; grid-column: 1 / -1; }
  .stats > :first-child:not(.stat-raised) { grid-column: auto; }
}
</style>
