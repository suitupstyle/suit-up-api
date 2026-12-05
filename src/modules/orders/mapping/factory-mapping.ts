import { HttpError } from '../../../utils/error'
import { ExcelCellUpdate } from '../../../types/definitions'
import { MeasurementData } from '../interfaces/measurement-data'

/**
 * Single source of truth for which 3DLOOK value goes into which cell of the
 * factory booking sheet (templates/order.xlsx, sheet BOOKING, column N = NET
 * body measurements). Every value is a body measurement in cm.
 *
 * The field choices below are UNCHANGED from the original export. Rows marked
 * `review` are known not to match the validation study's tape definitions and
 * are waiting on the factory's definitions before they are changed:
 * see the SuitUp measurement pipeline audit (Dec 2026), findings F1 to F5, F14.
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
        source: 'volume_params.waist',
        get: (m) => m.volume_params.waist,
        review: 'Tape protocol measures the most protruding part of the belly; 3DLOOK abdomen may match better (F14)',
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
        review: 'Garment length, not a body measurement; tape protocol measures nape to waist (+28 cm bias in study) (F2)',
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
        review: 'Confirm against 3DLOOK neck_girth (F14)',
    },
    // Pants
    {
        cell: 'N27',
        label: 'Pants waist',
        source: 'volume_params.high_hips',
        get: (m) => m.volume_params.high_hips,
        review: 'Hip girth used for trouser waist (+14 cm bias in study) (F3)',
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
        source: 'front_params.crotch_length',
        get: (m) => m.front_params.crotch_length,
        review: 'Factory U-crotch is often the full front-to-back rise (total_crotch_length) (F5)',
    },
    {
        cell: 'N31',
        label: 'Pants length (L)',
        source: 'front_params.outseam',
        get: (m) => m.front_params.outseam,
        review: 'Outseam runs to the floor; tape protocol stops at the ankle (F4)',
    },
    {
        cell: 'N32',
        label: 'Pants length (R)',
        source: 'front_params.outseam',
        get: (m) => m.front_params.outseam,
        review: 'Outseam runs to the floor; tape protocol stops at the ankle (F4)',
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
        source: 'volume_params.waist',
        get: (m) => m.volume_params.waist,
    },
    {
        cell: 'N39',
        label: 'Waistcoat back length',
        source: 'front_params.jacket_length',
        get: (m) => m.front_params.jacket_length,
        review: 'Jacket garment length used for waistcoat (+32 cm bias in study) (F1)',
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
    'U-crotch': [15, 110],
    'Pants length (L)': [70, 145],
    'Pants length (R)': [70, 145],
    Knee: [25, 60],
    'Calf / bottom': [20, 60],
    'Waistcoat chest': [60, 170],
    'Waistcoat stomach': [50, 170],
    'Waistcoat back length': [30, 100],
}

/**
 * Turns a measurement record into factory cell updates, rounded to 0.1 cm.
 * Throws 422 if a value is missing or outside a plausible human range, so a
 * broken scan cannot silently reach the factory as a blank or a wrong-unit cell.
 */
export function toFactoryCells(m: MeasurementData, sheetName: string): ExcelCellUpdate[] {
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
