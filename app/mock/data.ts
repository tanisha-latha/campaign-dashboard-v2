// FAKE DATA - used while the back-end endpoints are being built.
// Returns exactly the shapes in app/types/dashboard.ts.
// Turn it off with NUXT_PUBLIC_USE_MOCK_DATA=false (see README.md).
//
// The numbers for "Spring Giveback" and the first 10 campaigns match
// Valentino's mockups. Everything else is generated from a fixed seed, so the
// data is the same on every reload and identical on the server and in the browser.
import { createError } from '#imports'
import type {
  CampaignDetail,
  CampaignsOverview,
  CampaignState,
  CampaignSummary,
  Donor,
  SourceCount,
  SurveyQuestion,
} from '~/types/dashboard'

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
// Rounded to the hour so the server render and the browser agree.
const NOW = Math.floor(Date.now() / HOUR) * HOUR

// ---------- small helpers ----------

// Seeded random numbers (mulberry32): same seed -> same sequence.
function seeded(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
type Rand = ReturnType<typeof seeded>

function hash(text: string) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

const between = (r: Rand, min: number, max: number) => min + Math.floor(r() * (max - min + 1))
const pick = <T>(r: Rand, items: readonly T[]): T => items[Math.floor(r() * items.length)] as T

function hexId(r: Rand) {
  let id = ''
  for (let i = 0; i < 24; i++) id += Math.floor(r() * 16).toString(16)
  return id
}

function slug(text: string) {
  return text.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function shuffle<T>(items: T[], r: Rand) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[items[i], items[j]] = [items[j] as T, items[i] as T]
  }
  return items
}

// Splits `total` into whole numbers proportional to `weights` that add up
// to exactly `total` (largest-remainder rounding).
function distribute(total: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0) || 1
  const raw = weights.map((w) => (total * w) / sum)
  const parts = raw.map(Math.floor)
  let left = total - parts.reduce((a, b) => a + b, 0)
  const order = raw.map((v, i) => ({ rest: v - Math.floor(v), i })).sort((a, b) => b.rest - a.rest)
  for (let k = 0; left > 0; k++, left--) {
    const i = order[k % order.length]!.i
    parts[i] = (parts[i] ?? 0) + 1
  }
  return parts
}

const pad = (n: number) => String(n).padStart(2, '0')
// Local calendar day as YYYY-MM-DD.
function isoDay(ms: number) {
  const d = new Date(ms)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
function startOfDay(ms: number) {
  return new Date(ms).setHours(0, 0, 0, 0)
}
function dayToMs(day: string) {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y!, m! - 1, d!).getTime()
}

const clone = <T>(value: T): T => structuredClone(value)

// ---------- campaigns ----------

// The rows shown in the campaign-list mockup, with the same numbers.
const FROM_MOCKUP: Array<{
  title: string
  companyName: string
  state: CampaignState
  donationCount: number
  totalRaised: number
  goal: number | null
  hoursSinceLastDonation: number | null
}> = [
  { title: 'Spring Giveback', companyName: 'Brightwater Homes', state: 'live', donationCount: 1284, totalRaised: 64200, goal: 80000, hoursSinceLastDonation: 2 },
  { title: 'Community Kitchen Drive', companyName: 'Maple Credit Union', state: 'live', donationCount: 962, totalRaised: 48100, goal: 60000, hoursSinceLastDonation: 3 },
  { title: 'Back to School Boost', companyName: 'Northline Outfitters', state: 'live', donationCount: 2310, totalRaised: 115500, goal: 100000, hoursSinceLastDonation: 1 },
  { title: 'Winter Warmth', companyName: 'Harbour Health', state: 'live', donationCount: 418, totalRaised: 20900, goal: 50000, hoursSinceLastDonation: 5 },
  { title: 'Neighbourhood Garden', companyName: 'Pine & Pour Coffee', state: 'live', donationCount: 205, totalRaised: 10250, goal: null, hoursSinceLastDonation: 26 },
  { title: 'Food Bank Friday', companyName: 'Harbour Health', state: 'live', donationCount: 744, totalRaised: 37200, goal: 40000, hoursSinceLastDonation: 4 },
  { title: 'Youth Sports Fund', companyName: 'Pine & Pour Coffee', state: 'live', donationCount: 530, totalRaised: 26500, goal: 30000, hoursSinceLastDonation: 6 },
  { title: 'Riverbank Cleanup', companyName: 'Northline Outfitters', state: 'live', donationCount: 0, totalRaised: 0, goal: 25000, hoursSinceLastDonation: null },
  { title: 'Holiday Hearts', companyName: 'Brightwater Homes', state: 'demo', donationCount: 36, totalRaised: 1800, goal: 10000, hoursSinceLastDonation: 75 },
  { title: 'Spring Clean Demo', companyName: 'Maple Credit Union', state: 'demo', donationCount: 12, totalRaised: 600, goal: 10000, hoursSinceLastDonation: 122 },
]

const TOTAL_CAMPAIGNS = 248
const TOTAL_LIVE = 38
const TOTAL_DEMO = 22

const CLIENTS = [
  'Brightwater Homes', 'Maple Credit Union', 'Northline Outfitters', 'Harbour Health', 'Pine & Pour Coffee',
  'Summit Dental', 'Cedar & Co. Realty', 'Prairie Bank', 'Lakeside Motors', 'Kindred Grocers',
] as const
const SEASONS = ['Spring', 'Summer', 'Fall', 'Winter', 'Holiday', 'Year-End', 'New Year', 'Earth Day', 'Giving Tuesday', 'Back to School'] as const
const THEMES = ['Food Bank', 'Warm Coats', 'Literacy', 'Clean Water', 'Animal Rescue', 'Mental Health', 'Youth Arts', 'Seniors Care', 'Tree Planting', 'Shelter', 'Hospital', 'Library', 'Sports', 'Music', 'Meals'] as const
const FORMATS = ['Drive', 'Giveback', 'Challenge', 'Week', 'Fund', 'Appeal', 'Boost', 'Days'] as const

let campaignsCache: CampaignSummary[] | null = null

function campaigns(): CampaignSummary[] {
  if (campaignsCache) return campaignsCache
  const r = seeded(20261120)
  const list: CampaignSummary[] = []
  const usedTitles = new Set<string>()

  for (const row of FROM_MOCKUP) {
    usedTitles.add(row.title)
    list.push({
      id: hexId(r),
      title: row.title,
      url: `${slug(row.title)}.goodnessgiveaway.org`,
      companyName: row.companyName,
      state: row.state,
      donationCount: row.donationCount,
      totalRaised: row.totalRaised,
      goal: row.goal,
      lastDonationAt: row.hoursSinceLastDonation === null ? null : new Date(NOW - row.hoursSinceLastDonation * HOUR).toISOString(),
    })
  }

  let liveLeft = TOTAL_LIVE - list.filter((c) => c.state === 'live').length
  let demoLeft = TOTAL_DEMO - list.filter((c) => c.state === 'demo').length

  while (list.length < TOTAL_CAMPAIGNS) {
    let title = `${pick(r, SEASONS)} ${pick(r, THEMES)} ${pick(r, FORMATS)}`
    for (let year = 2022; usedTitles.has(title); year++) title = `${title.replace(/ \d{4}$/, '')} ${year}`
    usedTitles.add(title)

    let state: CampaignState = 'ended'
    if (liveLeft > 0) { state = 'live'; liveLeft-- }
    else if (demoLeft > 0) { state = 'demo'; demoLeft-- }

    const donationCount =
      state === 'live' ? between(r, 40, 2200) : state === 'demo' ? between(r, 0, 60) : between(r, 50, 3000)
    const averageGift = pick(r, [20, 25, 30, 40, 50, 60])
    const totalRaised = donationCount * averageGift
    const goal = r() < 0.15 ? null : Math.max(5000, Math.round(totalRaised / (0.3 + r()) / 5000) * 5000)

    let lastDonationAt: string | null = null
    if (donationCount > 0) {
      const ago =
        state === 'live' ? between(r, 10, 47 * 60) * MINUTE
        : state === 'demo' ? between(r, 1, 20) * DAY
        : between(r, 14, 600) * DAY
      lastDonationAt = new Date(NOW - ago).toISOString()
    }

    list.push({
      id: hexId(r),
      title,
      url: `${slug(title)}.goodnessgiveaway.org`,
      companyName: pick(r, CLIENTS),
      state,
      donationCount,
      totalRaised,
      goal,
      lastDonationAt,
    })
  }

  campaignsCache = list
  return list
}

function findCampaign(id: string): CampaignSummary {
  const campaign = campaigns().find((c) => c.id === id)
  if (!campaign) throw createError({ statusCode: 404, statusMessage: 'Campaign not found' })
  return campaign
}

// ---------- campaign detail ----------

const SOURCES = ['Email', 'Instagram', 'Direct', 'Facebook', 'Partner site', 'Other'] as const
const SOURCE_WEIGHTS = [38, 24, 17, 12, 6, 3]

const SURVEY = [
  { question: 'Why did you take part?', answers: [['To support a local cause', 52], ['To enter the giveaway', 21], ['A friend shared it', 19], ['Other', 8]] },
  { question: 'How did you hear about this giveaway?', answers: [['Email from the brand', 37], ['Social media', 32], ['In store', 18], ['Friend or family', 12]] },
  { question: 'Would you take part again?', answers: [['Yes', 81], ['Maybe', 15], ['No', 4]] },
] as const

// Exact numbers from the Spring Giveback mockup.
const SPRING_SOURCES: SourceCount[] = [
  { source: 'Email', count: 488 },
  { source: 'Instagram', count: 308 },
  { source: 'Direct', count: 218 },
  { source: 'Facebook', count: 154 },
  { source: 'Partner site', count: 77 },
  { source: 'Other', count: 39 },
]
const SPRING_SURVEY: SurveyQuestion[] = [
  { question: 'Why did you take part?', responses: 1102, answers: [{ label: 'To support a local cause', count: 574 }, { label: 'To enter the giveaway', count: 231 }, { label: 'A friend shared it', count: 209 }, { label: 'Other', count: 88 }] },
  { question: 'How did you hear about this giveaway?', responses: 1102, answers: [{ label: 'Email from the brand', count: 412 }, { label: 'Social media', count: 358 }, { label: 'In store', count: 201 }, { label: 'Friend or family', count: 131 }] },
  { question: 'Would you take part again?', responses: 1102, answers: [{ label: 'Yes', count: 893 }, { label: 'Maybe', count: 165 }, { label: 'No', count: 44 }] },
]

// The detail without recentDonations (that comes from the donors list).
type DetailBase = Omit<CampaignDetail, 'recentDonations'>
const detailCache = new Map<string, DetailBase>()

function detail(campaign: CampaignSummary): DetailBase {
  const cached = detailCache.get(campaign.id)
  if (cached) return cached

  const r = seeded(hash(`${campaign.id}:detail`))
  const isSpring = campaign.title === 'Spring Giveback'
  const lastDay = startOfDay(campaign.lastDonationAt ? Date.parse(campaign.lastDonationAt) : NOW)
  const days = isSpring ? 30 : between(r, 14, 60)
  const firstDay = lastDay - (days - 1) * DAY

  // Daily donations: a gentle upward trend with noise.
  const weights = Array.from({ length: days }, (_, i) => (0.6 + (0.8 * i) / days) * (0.55 + r() * 0.9))
  const donationsByDay = distribute(campaign.donationCount, weights).map((count, i) => ({
    date: isoDay(firstDay + i * DAY),
    count,
  }))

  const sources = isSpring
    ? SPRING_SOURCES
    : distribute(campaign.donationCount, SOURCE_WEIGHTS.map((w) => w * (0.7 + r() * 0.6)))
        .map((count, i) => ({ source: SOURCES[i] as string, count }))
        .sort((a, b) => b.count - a.count)

  const responses = Math.round(campaign.donationCount * 0.858)
  const survey: SurveyQuestion[] = isSpring
    ? SPRING_SURVEY
    : SURVEY.map((q) => ({
        question: q.question,
        responses,
        answers: distribute(responses, q.answers.map(([, pct]) => pct * (0.75 + r() * 0.5))).map((count, i) => ({
          label: q.answers[i]![0],
          count,
        })),
      }))

  // Two of the mockup campaigns show the other analytics states, so they're
  // easy to find: Winter Warmth (not connected), Food Bank Friday (unavailable).
  const analytics: CampaignDetail['analytics'] =
    campaign.title === 'Winter Warmth' ? { status: 'not_connected' }
    : campaign.title === 'Food Bank Friday' ? { status: 'unavailable' }
    : isSpring ? { status: 'connected', pageViews: 18940 }
    : r() < 0.1 ? { status: 'not_connected' }
    : {
        status: 'connected',
        pageViews: campaign.donationCount === 0
          ? between(r, 40, 400)
          : Math.round(campaign.donationCount / (0.04 + r() * 0.05)),
      }

  // Scheduled end: in the past for ended campaigns, ahead for the others
  // (Spring Giveback: 25 days left, like the mockup).
  const endDay =
    campaign.state === 'ended' ? lastDay
    : startOfDay(NOW) + (isSpring ? 24 : between(r, 3, 60)) * DAY

  const result: DetailBase = {
    ...campaign,
    giveawayType: 'Donation giveaway',
    startDate: new Date(firstDay).toISOString(),
    endDate: new Date(endDay + DAY - 1).toISOString(),
    donationsByDay,
    sources,
    analytics,
    survey,
  }
  detailCache.set(campaign.id, result)
  return result
}

// ---------- donors ----------

const FIRST_NAMES = ['Alex', 'Sam', 'Jordan', 'Taylor', 'Casey', 'Riley', 'Morgan', 'Jamie', 'Avery', 'Quinn', 'Drew', 'Parker', 'Reese', 'Rowan', 'Skyler', 'Emerson', 'Hayden', 'Logan', 'Cameron', 'Devon', 'Kai', 'Noor', 'Priya', 'Mateo', 'Leah', 'Omar', 'Mei', 'Lucas', 'Ava', 'Noah'] as const
const LAST_NAMES = ['Morgan', 'Rivera', 'Lee', 'Chen', 'Brooks', 'Patel', 'Diaz', 'Ortiz', 'Nguyen', 'Smith', 'Wong', 'Singh', 'Kim', 'Martin', 'Roy', 'Tremblay', 'Gagnon', 'Wilson', 'Clark', 'Young', 'Hall', 'Allen', 'King', 'Scott', 'Green', 'Baker', 'Adams', 'Hill', 'Ali', 'Khan'] as const
const AMOUNTS = [10, 20, 20, 25, 25, 30, 50, 50, 50, 50, 75, 100] as const

// The 8 most recent Spring Giveback donors, as shown in the donors mockup.
// (They keep the generated dates, so they stay the most recent.)
const SPRING_RECENT = [
  { firstName: 'Alex', lastName: 'Morgan', amount: 50, source: 'Email', surveyAnswered: true },
  { firstName: 'Sam', lastName: 'Rivera', amount: 25, source: 'Instagram', surveyAnswered: true },
  { firstName: 'Jordan', lastName: 'Lee', amount: 100, source: 'Direct', surveyAnswered: false },
  { firstName: 'Taylor', lastName: 'Chen', amount: 50, source: 'Email', surveyAnswered: true },
  { firstName: 'Casey', lastName: 'Brooks', amount: 75, source: 'Facebook', surveyAnswered: true },
  { firstName: 'Riley', lastName: 'Patel', amount: 20, source: 'Partner site', surveyAnswered: false },
  { firstName: 'Morgan', lastName: 'Diaz', amount: 50, source: 'Email', surveyAnswered: true },
  { firstName: 'Jamie', lastName: 'Ortiz', amount: 30, source: 'Instagram', surveyAnswered: true },
]

const donorsCache = new Map<string, Donor[]>()

function donors(campaign: CampaignSummary): Donor[] {
  const cached = donorsCache.get(campaign.id)
  if (cached) return cached

  const d = detail(campaign)
  const r = seeded(hash(`${campaign.id}:donors`))

  // Sources and survey answers match the detail page's totals exactly.
  const sourceBag = shuffle(d.sources.flatMap((s) => Array<string>(s.count).fill(s.source)), r)
  const answered = d.survey[0]?.responses ?? 0
  const answeredBag = shuffle(
    Array.from({ length: campaign.donationCount }, (_, i) => i < answered),
    r,
  )

  const list: Donor[] = []
  const emailsUsed = new Map<string, number>()
  for (const day of d.donationsByDay) {
    const dayStart = dayToMs(day.date)
    for (let j = 0; j < day.count; j++) {
      const at = Math.min(dayStart + Math.floor(r() * DAY), NOW - between(r, 1, 600) * MINUTE)
      const firstName = pick(r, FIRST_NAMES)
      const lastName = pick(r, LAST_NAMES)
      const base = `${firstName}.${lastName}`.toLowerCase()
      const n = emailsUsed.get(base) ?? 0
      emailsUsed.set(base, n + 1)
      list.push({
        donationId: hexId(r),
        firstName,
        lastName,
        email: `${base}${n ? n + 1 : ''}@example.com`,
        amount: pick(r, AMOUNTS),
        donatedAt: new Date(at).toISOString(),
        source: sourceBag[list.length] ?? 'Other',
        surveyAnswered: answeredBag[list.length] ?? false,
      })
    }
  }
  list.sort((a, b) => b.donatedAt.localeCompare(a.donatedAt))

  if (campaign.title === 'Spring Giveback') {
    SPRING_RECENT.forEach((row, i) => {
      const donor = list[i]
      if (!donor) return
      Object.assign(donor, {
        firstName: row.firstName,
        lastName: row.lastName,
        email: `${row.firstName}.${row.lastName}@example.com`.toLowerCase(),
        amount: row.amount,
        source: row.source,
        surveyAnswered: row.surveyAnswered,
      })
    })
    // "Recent donations" in the mockup: 12 min, 38 min, 1 h, 2 h, 3 h ago.
    ;[12, 38, 60, 120, 180].forEach((minutes, i) => {
      const donor = list[i]
      if (donor) donor.donatedAt = new Date(Date.now() - minutes * MINUTE).toISOString()
    })
    list.sort((a, b) => b.donatedAt.localeCompare(a.donatedAt))
  }

  donorsCache.set(campaign.id, list)
  return list
}

// ---------- the fake API ----------
// Same function names and return types as the real calls in
// app/composables/useDashboardApi.ts.

export const mockApi = {
  async listCampaigns(): Promise<CampaignSummary[]> {
    return clone(campaigns())
  },

  async getOverview(): Promise<CampaignsOverview> {
    const list = campaigns()
    return {
      liveCampaigns: list.filter((c) => c.state === 'live').length,
      totalDonations: list.reduce((sum, c) => sum + c.donationCount, 0),
      totalRaised: list.reduce((sum, c) => sum + c.totalRaised, 0),
    }
  },

  async getCampaign(id: string): Promise<CampaignDetail> {
    const campaign = findCampaign(id)
    const recentDonations = donors(campaign)
      .slice(0, 5)
      .map(({ amount, source, donatedAt }) => ({ amount, source, donatedAt }))
    return clone({ ...detail(campaign), recentDonations })
  },

  async listDonors(id: string): Promise<Donor[]> {
    return clone(donors(findCampaign(id)))
  },
}
