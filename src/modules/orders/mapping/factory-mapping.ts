import { HttpError } from '../../../utils/error'
import { ExcelCellUpdate } from '../../../types/definitions'
import { MeasurementData } from '../interfaces/measurement-data'

/**
 * Single source of truth for which 3DLOOK value goes into which cell of the
 * factory booking sheet (templates/order.xlsx, sheet BOOKING, column N = NET
 * body measurements). Every value is a body measurement in cm.
 *
 * The factory's order-form guide refers to a separate measurement guide that
 * SuitUp does not have, so rows marked `review` use standard tailoring
 * definitions as a working assumption (approved Dec 2026) until the tailor
 * confirms them. See the SuitUp measurement pipeline audit, findings F1 to F5, F14.
 */
export interface FactoryCell {
    cell: string
    label: string
    source: string
    get: (m: MeasurementData) => number | undefined
    review?: string
}

export const FACTORY_MAP: readonly FactoryCell[] = [
    // Jacket
    {
        cell: 'N12',
        label: 'Chest',
        source: 'volume_params.chest',
        get: (m) => m.volume_params.chest,
    },
    {
        cell: 'N13',
        label: 'Stomach',
        source: 'volume_params.abdomen',
        get: (m) => m.volume_params.abdomen,
        review: 'Working definition (factory guide has none): girth at the fullest part of the belly',
    },
    {
        cell: 'N14',
        label: 'Seat (hips)',
        source: 'volume_params.low_hips',
        get: (m) => m.volume_params.low_hips,
    },
    {
        cell: 'N15',
        label: 'Bicep',
        source: 'volume_params.bicep',
        get: (m) => m.volume_params.bicep,
    },
    {
        cell: 'N16',
        label: 'Sleeve length (L)',
        source: 'front_params.sleeve_length',
        get: (m) => m.front_params.sleeve_length,
    },
    {
        cell: 'N17',
        label: 'Sleeve length (R)',
        source: 'front_params.sleeve_length',
        get: (m) => m.front_params.sleeve_length,
    },
    {
        cell: 'N18',
        label: 'Back length',
        source: 'front_params.new_jacket_length',
        get: (m) => m.front_params.new_jacket_length,
        review: 'Working definition: jacket back length (garment length from nape to hem). The study tape measured nape to waist, which is a different measurement',
    },
    {
        cell: 'N19',
        label: 'Shoulder',
        source: 'front_params.shoulders',
        get: (m) => m.front_params.shoulders,
    },
    {
        cell: 'N23',
        label: 'Wrist',
        source: 'volume_params.wrist',
        get: (m) => m.volume_params.wrist,
    },
    {
        cell: 'N24',
        label: 'Neck',
        source: 'volume_params.neck',
        get: (m) => m.volume_params.neck,
        review: 'Working definition: girth at the base of the neck, where the jacket collar sits',
    },
    // Pants
    {
        cell: 'N27',
        label: 'Pants waist',
        source: 'volume_params.waist',
        get: (m) => m.volume_params.waist,
        review: 'Working definition: girth where the trousers sit, at the natural waist',
    },
    {
        cell: 'N28',
        label: 'Hips (seat)',
        source: 'volume_params.low_hips',
        get: (m) => m.volume_params.low_hips,
    },
    {
        cell: 'N29',
        label: 'Thigh',
        source: 'volume_params.thigh',
        get: (m) => m.volume_params.thigh,
    },
    {
        cell: 'N30',
        label: 'U-crotch',
        source: 'front_params.total_crotch_length',
        get: (m) => m.front_params.total_crotch_length,
        review: 'Working definition: full rise from front waistband through the crotch to back waistband',
    },
    {
        cell: 'N31',
        label: 'Pants length (L)',
        source: 'front_params.outseam',
        get: (m) => m.front_params.outseam,
        review: 'Working definition: outseam from the waist to the floor, barefoot. The study tape stopped at the ankle',
    },
    {
        cell: 'N32',
        label: 'Pants length (R)',
        source: 'front_params.outseam',
        get: (m) => m.front_params.outseam,
        review: 'Working definition: outseam from the waist to the floor, barefoot. The study tape stopped at the ankle',
    },
    { cell: 'N33', label: 'Knee', source: 'volume_params.knee', get: (m) => m.volume_params.knee },
    {
        cell: 'N34',
        label: 'Calf / bottom',
        source: 'volume_params.calf',
        get: (m) => m.volume_params.calf,
    },
    // Waistcoat
    {
        cell: 'N37',
        label: 'Waistcoat chest',
        source: 'volume_params.chest',
        get: (m) => m.volume_params.chest,
    },
    {
        cell: 'N38',
        label: 'Waistcoat stomach',
        source: 'volume_params.abdomen',
        get: (m) => m.volume_params.abdomen,
    },
    {
        cell: 'N39',
        label: 'Waistcoat back length',
        source: 'front_params.nape_to_waist_centre_back',
        get: (m) => m.front_params.nape_to_waist_centre_back,
        review: 'Working definition: nape down the centre back to the natural waist',
    },
] as const

/** Plausible adult body ranges in cm. A value outside one is almost certainly a unit or mapping error. */
const PLAUSIBLE_CM: Record<string, [number, number]> = {
    Chest: [60, 170],
    Stomach: [50, 170],
    'Seat (hips)': [60, 170],
    Bicep: [15, 60],
    'Sleeve length (L)': [35, 85],
    'Sleeve length (R)': [35, 85],
    'Back length': [30, 100],
    Shoulder: [25, 65],
    Wrist: [10, 30],
    Neck: [25, 60],
    'Pants waist': [50, 170],
    'Hips (seat)': [60, 170],
    Thigh: [30, 90],
    'U-crotch': [45, 120],
    'Pants length (L)': [70, 145],
    'Pants length (R)': [70, 145],
    Knee: [25, 60],
    'Calf / bottom': [20, 60],
    'Waistcoat chest': [60, 170],
    'Waistcoat stomach': [50, 170],
    'Waistcoat back length': [30, 75],
}

/**
 * Turns a measurement record into factory cell updates, rounded to 0.1 cm.
 * Throws 422 if a value is missing or outside a plausible human range, so a
 * broken scan cannot silently reach the factory as a blank or a wrong-unit cell.
 */
export function toFactoryCells(m: MeasurementData, sheetName: string): ExcelCellUpdate[] {
    const grade = shoulderSlopeGrade(m.front_params.shoulder_slope)
    return [
        ...measurementCells(m, sheetName),
        { sheetName, cellAddress: SHOULDER_SLOPE_CELLS.left, value: grade },
        { sheetName, cellAddress: SHOULDER_SLOPE_CELLS.right, value: grade },
    ]
}

/** BODY POSTURE > SHOULDER SLOPE dropdowns (template list AA373:AA379, options A to G). */
export const SHOULDER_SLOPE_CELLS = { left: 'E45', right: 'H45' } as const

/**
 * Working assumption (Dec 2026), to be confirmed with the tailor: the factory
 * grades shoulder slope A (squarest) to G (most sloping) with its own gauge,
 * and D is a normal shoulder of about 20 degrees. Each grade is 3 degrees wide.
 * 3DLOOK returns one angle in degrees, so both shoulders get the same grade.
 */
export const SHOULDER_SLOPE_UPPER_BOUNDS: readonly [string, number][] = [
    ['A', 12.5],
    ['B', 15.5],
    ['C', 18.5],
    ['D', 21.5],
    ['E', 24.5],
    ['F', 27.5],
    ['G', Infinity],
]

export function shoulderSlopeGrade(degrees: unknown): string {
    if (typeof degrees !== 'number' || !Number.isFinite(degrees)) {
        throw new HttpError(
            422,
            'Missing 3DLOOK value for Shoulder slope (front_params.shoulder_slope)'
        )
    }
    if (degrees < 5 || degrees > 40) {
        throw new HttpError(
            422,
            `Shoulder slope = ${degrees} degrees is outside the plausible range 5-40 degrees (front_params.shoulder_slope)`
        )
    }
    return SHOULDER_SLOPE_UPPER_BOUNDS.find(([, upper]) => degrees < upper)![0]
}

function measurementCells(m: MeasurementData, sheetName: string): ExcelCellUpdate[] {
    return FACTORY_MAP.map(({ cell, label, source, get }) => {
        const value = get(m)
        if (typeof value !== 'number' || !Number.isFinite(value)) {
            throw new HttpError(422, `Missing 3DLOOK value for ${label} (${source})`)
        }
        const [min, max] = PLAUSIBLE_CM[label]
        if (value < min || value > max) {
            throw new HttpError(
                422,
                `${label} = ${value} cm is outside the plausible range ${min}-${max} cm (${source})`
            )
        }
        return { sheetName, cellAddress: cell, value: Math.round(value * 10) / 10 }
    })
}
