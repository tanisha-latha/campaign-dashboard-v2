// The ONE place the pages get data from.
// While useMockData is true (nuxt.config.ts) it returns the fake data.
// When the back-end endpoints are ready, set NUXT_PUBLIC_USE_MOCK_DATA=false
// and the same functions call the real API instead. Pages don't change.
import type { CampaignDetail, CampaignsOverview, CampaignSummary, Donor } from '~/types/dashboard'
import { mockApi } from '~/mock/data'

export function useDashboardApi() {
  const { apiBase, useMockData } = useRuntimeConfig().public

  const get = <T>(path: string) => $fetch<T>(path, { baseURL: apiBase })

  return {
    listCampaigns: (): Promise<CampaignSummary[]> =>
      useMockData ? mockApi.listCampaigns() : get('/campaigns'),

    getOverview: (): Promise<CampaignsOverview> =>
      useMockData ? mockApi.getOverview() : get('/campaigns/overview'),

    getCampaign: (id: string): Promise<CampaignDetail> =>
      useMockData ? mockApi.getCampaign(id) : get(`/campaigns/${encodeURIComponent(id)}`),

    listDonors: (id: string): Promise<Donor[]> =>
      useMockData ? mockApi.listDonors(id) : get(`/campaigns/${encodeURIComponent(id)}/donors`),
  }
}
