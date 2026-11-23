# Campaign Dashboard (front-end)

Nuxt 4 + Vue 3 + Pinia. Built from Valentino's mockups:

| Page | Route |
| --- | --- |
| Campaign list | `/` |
| Campaign detail | `/campaigns/:id` |
| Donors (internal only) | `/campaigns/:id/donors` |

Every page also has a phone layout (below 820px wide).

## Run it

```
npm install
npm run dev
```

Open http://localhost:3100. It uses port 3100 because `front-end-vue-3` uses 3000.

## Fake data vs the real back-end

All data goes through one file: `app/composables/useDashboardApi.ts`.

- **Now:** `useMockData` is `true` (in `nuxt.config.ts`), so pages use the fake data in `app/mock/data.ts`. The numbers for "Spring Giveback" and the first 10 campaigns match the mockups.
- **When the endpoints are ready:** create a `.env` file with:
  ```
  NUXT_PUBLIC_USE_MOCK_DATA=false
  NUXT_PUBLIC_API_BASE=http://localhost:8080
  ```
  Restart `npm run dev`. No page code changes as long as the endpoints return the shapes below.

## Endpoints the front-end needs

Exact field types are in `app/types/dashboard.ts`. Money is in dollars. Dates are ISO strings.

| Endpoint | Returns | Used by |
| --- | --- | --- |
| `GET /campaigns` | `CampaignSummary[]`: id, title, url, companyName, state (`live` / `demo` / `ended`), donationCount, totalRaised, goal (or null), lastDonationAt (or null) | Campaign list |
| `GET /campaigns/overview` | `{ liveCampaigns, totalDonations, totalRaised }` | Numbers above the list |
| `GET /campaigns/{id}` | `CampaignDetail`: the summary fields plus giveawayType, startDate, endDate (scheduled end), donationsByDay `[{date, count}]`, sources `[{source, count}]`, recentDonations (latest 5: `[{amount, source, donatedAt}]`, no names), analytics (`{status: "connected", pageViews}` / `{status: "not_connected"}` / `{status: "unavailable"}`), survey `[{question, responses, answers: [{label, count}]}]` | Campaign detail |
| `GET /campaigns/{id}/donors` | `Donor[]`: donationId, firstName, lastName, email, amount, donatedAt, source, surveyAnswered | Donors page |

The first version (KAN-32/33) only needs `GET /campaigns`. The other endpoints can come later. Until then those pages keep using fake data if you leave `useMockData` on.

Notes for the back-end team:
- **No `name` field:** Mongo campaigns have `title` and `url`, but no `name`. The ticket's "Name" is assumed to be the client: `company.name` → `companyName`.
- **Donors page needs a permission check:** it shows names and emails, so `GET /campaigns/{id}/donors` must check that the person asking is allowed to see them.
- **Page views:** these come from Google Analytics, not Mongo. Send `not_connected` until that's set up, and `unavailable` when Google Analytics can't be reached (the page then shows a warning but everything else still works).

## Where to see each state with the fake data

| State | Campaign |
| --- | --- |
| Normal (matches the main mockup) | Spring Giveback |
| Demo campaign banner | Holiday Hearts, Spring Clean Demo |
| No donations yet | Riverbank Cleanup |
| Analytics "Not connected" | Winter Warmth |
| Analytics "Unavailable" | Food Bank Friday |
| Loading placeholder | Shows briefly when opening any campaign from the list |
