import { expect, it } from 'vitest'
import type { BuildingInputTypes, LL84QueryPropertyTypes } from 'types'
import { LL84SelectionToLL97Inputs } from './ll84_query_to_ll97_inputs'
import { LL97OutputsFromBuildingInputs } from './ll97_output_calcs'

const load = (grid_kbtu: string, solar_kbtu: string) =>
  LL84SelectionToLL97Inputs({
    electricity_consumption_kbtu: grid_kbtu,
    electricity_onsite_generated_kbtu: solar_kbtu,
  } as LL84QueryPropertyTypes)

const calculate = (inputs: ReturnType<typeof load>) => {
  const fuel = { consumption: 0, rate: 1 }
  return LL97OutputsFromBuildingInputs({
    building_types: [{ building_id: 0, building_type: 'Office', building_area: 50000 }],
    utilities: {
      elec: { consumption: inputs.elec_kwh, rate: 1 },
      gas: fuel,
      steam: fuel,
      fuel_two: fuel,
      fuel_four: fuel,
    },
    electric_onsite_generation: { photovoltaic: { consumption: inputs.elec_onsite_gen_kwh } },
    is_default_rates: false,
  } as unknown as BuildingInputTypes)
}

const electricityCounted = (inputs: ReturnType<typeof load>) =>
  calculate(inputs).annual_result_array[0].native_energy.absolute.elec

// Property 1296056, calendar year 2025: the city reports 589,650 kWh from the grid,
// 257,367 kWh of solar used on site and 847,017 kWh in total.
it('counts a solar building as its grid purchases, not less', () => {
  const inputs = load('2011887.2', '878136.2')

  expect(inputs.elec_onsite_gen_kwh).toBeCloseTo(257367, -1)
  expect(inputs.elec_kwh).toBeCloseTo(847017, -1)
  expect(electricityCounted(inputs)).toBeCloseTo(589650, -1)
})

it('leaves a building without solar unchanged', () => {
  const inputs = load('3412000', 'Not Available')

  expect(inputs.elec_kwh).toBe(1000000)
  expect(electricityCounted(inputs)).toBe(1000000)
})

it('shows results for a building that runs entirely on solar', () => {
  const inputs = load('0', '51180')

  expect(electricityCounted(inputs)).toBe(0)
  expect(calculate(inputs).is_input_info_missing).toBe(false)
})

it('treats a solar building with no grid figure as missing data, not zero use', () => {
  const inputs = load('Not Available', '1089844')

  expect(calculate(inputs).is_input_info_missing).toBe(true)
})
