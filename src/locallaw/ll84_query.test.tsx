import { afterEach, expect, it, vi } from 'vitest'
import type { LL84QueryPropertyTypes, LL84YearTypes } from 'types'
import { handleLL84QueryResponse } from './ll84_query'

afterEach(() => vi.unstubAllGlobals())

// These calendar years share one NYC dataset, so a missing filter silently mixes years.
it.each([
  ['ll84_2026_cal_2025', '2025'],
  ['ll84_2025_cal_2024', '2024'],
  ['ll84_2024_cal_2023', '2023'],
  ['ll84_2023_cal_2022', '2022'],
])('%s only requests report_year %s', async (key, report_year) => {
  const fetchMock = vi.fn(async (_url: string) => new Response('[]'))
  vi.stubGlobal('fetch', fetchMock)

  await handleLL84QueryResponse('broadway', key as LL84YearTypes, vi.fn(), vi.fn())

  expect(fetchMock.mock.calls[0][0]).toContain(`report_year = '${report_year}'`)
})

it.each(['Community Center and Social Meeting Hall', 'Social/Meeting Hall'])(
  'loads "%s" as Social/Meeting Hall without a warning',
  async ll84_type => {
    const row = {
      largest_property_use_type: ll84_type,
      _2nd_largest_property_use: ll84_type,
      _3rd_largest_property_use: ll84_type,
    }
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify([row])))
    let results: LL84QueryPropertyTypes[] = []

    await handleLL84QueryResponse('x', 'll84_2026_cal_2025', r => (results = r), vi.fn())

    expect(results[0]).toMatchObject({
      '1st_property_use_type': 'Social/Meeting Hall',
      '2nd_property_use_type': 'Social/Meeting Hall',
      '3rd_property_use_type': 'Social/Meeting Hall',
      is_type_lookup_error: false,
    })
  }
)

it('escapes apostrophes and URL characters in the search text', async () => {
  const fetchMock = vi.fn(async (_url: string) => new Response('[]'))
  vi.stubGlobal('fetch', fetchMock)

  await handleLL84QueryResponse("Macy's & Co #2", 'll84_2026_cal_2025', vi.fn(), vi.fn())

  const query = new URL(fetchMock.mock.calls[0][0].trim()).searchParams.get('$query')
  expect(query).toContain("LIKE '%MACY''S & CO #2%'")
  expect(query).toContain("report_year = '2025'")
})
