// The shapes the dashboard expects from the back-end.
// The fake data (app/mock/data.ts) returns exactly these shapes, so when the
// real endpoints return the same JSON, no page needs to change.
// Endpoint list: see README.md.

// "live" and "demo" are the two filters in the design; "ended" campaigns
// only show under "All".
export type CampaignState = 'live' | 'demo' | 'ended'

// One row of the campaigns list.  GET /campaigns -> CampaignSummary[]
export interface CampaignSummary {
  id: string
  title: string
  // Lookup key in Mongo, e.g. "spring-giveback.goodnessgiveaway.org"
  url: string
  // The client running the campaign (Mongo: campaign.company)
  companyName: string
  state: CampaignState
  donationCount: number
  // Dollars
  totalRaised: number
  // Dollars; null when the campaign has no goal
  goal: number | null
  // ISO date-time of the latest donation; null when there are none
  lastDonationAt: string | null
}

// The three numbers above the list.  GET /campaigns/overview
export interface CampaignsOverview {
  liveCampaigns: number
  totalDonations: number
  totalRaised: number
}

export interface DailyCount {
  // YYYY-MM-DD
  date: string
  count: number
}

export interface SourceCount {
  // "Email", "Instagram", "Direct", "Facebook", "Partner site", "Other"
  source: string
  count: number
}

export interface SurveyQuestion {
  question: string
  responses: number
  answers: { label: string; count: number }[]
}

// One campaign's detail page.  GET /campaigns/{id}
export interface CampaignDetail extends CampaignSummary {
  // Shown as a tag next to the client, e.g. "Donation giveaway"
  giveawayType: string
  // ISO date-times. endDate is the scheduled end (may be in the future);
  // null when the campaign has no end date.
  startDate: string
  endDate: string | null
  donationsByDay: DailyCount[]
  sources: SourceCount[]
  // Latest 5 donations, without names (names are only on the donors page)
  recentDonations: RecentDonation[]
  // Page views from Google Analytics
  analytics: Analytics
  survey: SurveyQuestion[]
}

// connected:     page views are available
// not_connected: analytics was never set up for this campaign
// unavailable:   set up, but Google Analytics can't be reached right now
export type Analytics =
  | { status: 'connected'; pageViews: number }
  | { status: 'not_connected' }
  | { status: 'unavailable' }

export interface RecentDonation {
  // Dollars
  amount: number
  source: string
  // ISO date-time
  donatedAt: string
}

// One row of the internal donors page.  GET /campaigns/{id}/donors
export interface Donor {
  donationId: string
  firstName: string
  lastName: string
  email: string
  // Dollars
  amount: number
  // ISO date-time
  donatedAt: string
  source: string
  surveyAnswered: boolean
}
