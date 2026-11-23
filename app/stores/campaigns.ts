// Campaign list + the list page's filters.
// Kept in Pinia so search, filters, sort and page survive opening a
// campaign and coming back.
import type { CampaignState, CampaignSummary, CampaignsOverview } from '~/types/dashboard'

export type StateFilter = 'all' | 'live' | 'demo'
export type SortKey =
  | 'default'
  | 'title'
  | 'companyName'
  | 'state'
  | 'donationCount'
  | 'totalRaised'
  | 'progress'
  | 'lastDonationAt'

export const PAGE_SIZE = 10

const STATE_ORDER: Record<CampaignState, number> = { live: 0, demo: 1, ended: 2 }

const compare = (a: string | number, b: string | number) => (a < b ? -1 : a > b ? 1 : 0)
const lastDonationTime = (c: CampaignSummary) => (c.lastDonationAt ? Date.parse(c.lastDonationAt) : 0)
// Campaigns without a goal sort below 0%.
const progress = (c: CampaignSummary) => (c.goal ? c.totalRaised / c.goal : -1)

export const useCampaignsStore = defineStore('campaigns', () => {
  const api = useDashboardApi()

  // --- data ---
  const campaigns = ref<CampaignSummary[]>([])
  const overview = ref<CampaignsOverview | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)
  const loadedAt = ref<number | null>(null)

  // --- filters (the design opens on "Live") ---
  const search = ref('')
  const stateFilter = ref<StateFilter>('live')
  const client = ref('all')
  const sortKey = ref<SortKey>('default')
  const sortDir = ref<'asc' | 'desc'>('desc')
  const page = ref(1)

  async function load() {
    loading.value = true
    error.value = null
    try {
      const [list, totals] = await Promise.all([api.listCampaigns(), api.getOverview()])
      campaigns.value = list
      overview.value = totals
      loadedAt.value = Date.now()
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Could not load campaigns.'
    } finally {
      loading.value = false
    }
  }

  const clients = computed(() => [...new Set(campaigns.value.map((c) => c.companyName))].sort())

  const filtered = computed(() => {
    const query = search.value.trim().toLowerCase()
    return campaigns.value.filter(
      (c) =>
        (stateFilter.value === 'all' || c.state === stateFilter.value) &&
        (client.value === 'all' || c.companyName === client.value) &&
        (!query || c.title.toLowerCase().includes(query) || c.companyName.toLowerCase().includes(query)),
    )
  })

  const sorted = computed(() => {
    const list = [...filtered.value]
    // Default order: live first, then most recent donation.
    if (sortKey.value === 'default') {
      return list.sort(
        (a, b) => STATE_ORDER[a.state] - STATE_ORDER[b.state] || lastDonationTime(b) - lastDonationTime(a),
      )
    }
    const valueOf = (c: CampaignSummary): string | number => {
      switch (sortKey.value) {
        case 'title': return c.title.toLowerCase()
        case 'companyName': return c.companyName.toLowerCase()
        case 'state': return STATE_ORDER[c.state]
        case 'donationCount': return c.donationCount
        case 'totalRaised': return c.totalRaised
        case 'progress': return progress(c)
        default: return lastDonationTime(c)
      }
    }
    const direction = sortDir.value === 'asc' ? 1 : -1
    return list.sort((a, b) => compare(valueOf(a), valueOf(b)) * direction)
  })

  const pageCount = computed(() => Math.max(1, Math.ceil(sorted.value.length / PAGE_SIZE)))
  const pageItems = computed(() => sorted.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE))

  // Changing what's shown jumps back to page 1.
  watch([search, stateFilter, client, sortKey, sortDir], () => {
    page.value = 1
  })

  // Clicking a column: first click sorts (A→Z for text, high→low for numbers),
  // second click flips it.
  function sortBy(key: Exclude<SortKey, 'default'>) {
    if (sortKey.value === key) {
      sortDir.value = sortDir.value === 'asc' ? 'desc' : 'asc'
    } else {
      sortKey.value = key
      sortDir.value = key === 'title' || key === 'companyName' || key === 'state' ? 'asc' : 'desc'
    }
  }

  return {
    campaigns, overview, loading, error, loadedAt,
    search, stateFilter, client, sortKey, sortDir, page,
    clients, filtered, sorted, pageCount, pageItems,
    load, sortBy,
  }
})
