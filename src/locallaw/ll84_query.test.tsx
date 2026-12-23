import { afterEach, expect, it, vi } from 'vitest'
import type { LL84YearTypes } from 'types'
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
