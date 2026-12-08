import { describe, expect, it } from 'vitest'

import {
    FACTORY_MAP,
    shoulderSlopeGrade,
    toFactoryCells,
} from '../src/modules/orders/mapping/factory-mapping'
import { examplePerson } from './fixtures'

const cellsOf = (m = examplePerson()) =>
    Object.fromEntries(toFactoryCells(m, 'BOOKING').map((c) => [c.cellAddress, c.value]))

describe('factory mapping', () => {
    it('fills every measurement cell of the booking sheet exactly once', () => {
        const cells = toFactoryCells(examplePerson(), 'BOOKING').map((c) => c.cellAddress)
        expect(cells).toEqual([
            'N12',
            'N13',
            'N14',
            'N15',
            'N16',
            'N17',
            'N18',
            'N19',
            'N23',
            'N24',
            'N27',
            'N28',
            'N29',
            'N30',
            'N31',
            'N32',
            'N33',
            'N34',
            'N37',
            'N38',
            'N39',
            'E45',
            'H45',
        ])
        expect(new Set(cells).size).toBe(cells.length)
    })

    it('reads each cell from the intended 3DLOOK field (golden test)', () => {
        const m = examplePerson()
        const read = (source: string) => {
            const [group, field] = source.split('.')
            return (m as unknown as Record<string, Record<string, number>>)[group][field]
        }
        // Every distinct source field must carry a distinct value in the fixture,
        // otherwise a swapped field could pass unnoticed.
        const sources = [...new Set(FACTORY_MAP.map((r) => r.source))]
        const values = sources.map((s) => Math.round(read(s) * 10) / 10)
        expect(new Set(values).size).toBe(sources.length)

        const cells = cellsOf(m)
        for (const row of FACTORY_MAP) {
            expect(cells[row.cell], `${row.cell} ${row.label}`).toBe(
                Math.round(read(row.source) * 10) / 10
            )
        }
        // Pin the current field choice per cell, so any change is deliberate.
        expect(Object.fromEntries(FACTORY_MAP.map((r) => [r.cell, r.source]))).toMatchSnapshot()
    })

    it('rounds to 0.1 cm', () => {
        const m = examplePerson()
        m.volume_params.chest = 102.9249
        expect(cellsOf(m).N12).toBe(102.9)
    })

    it('refuses a missing value instead of leaving a blank factory cell', () => {
        const m = examplePerson()
        delete (m.front_params as Partial<typeof m.front_params>).new_jacket_length
        expect(() => toFactoryCells(m, 'BOOKING')).toThrow(/Back length/)
    })

    it('refuses values in millimetres', () => {
        const m = examplePerson()
        m.volume_params.chest *= 10
        expect(() => toFactoryCells(m, 'BOOKING')).toThrow(/Chest .* plausible range/)
    })

    it('refuses values in inches', () => {
        const m = examplePerson()
        m.front_params.sleeve_length /= 2.54
        expect(() => toFactoryCells(m, 'BOOKING')).toThrow(/Sleeve length/)
    })

    it('flags every mapping row that still waits on the factory', () => {
        const review = FACTORY_MAP.filter((r) => r.review).map((r) => r.cell)
        expect(review).toEqual(['N13', 'N18', 'N24', 'N27', 'N30', 'N31', 'N32', 'N39'])
    })

    it('grades shoulder slope A (square) to G (sloping) on both shoulders', () => {
        expect(shoulderSlopeGrade(10)).toBe('A')
        expect(shoulderSlopeGrade(12.5)).toBe('B')
        expect(shoulderSlopeGrade(20)).toBe('D')
        expect(shoulderSlopeGrade(22.8)).toBe('E')
        expect(shoulderSlopeGrade(30)).toBe('G')
        const cells = cellsOf()
        expect(cells.E45).toBe('E')
        expect(cells.H45).toBe('E')
    })

    it('rejects a missing or implausible shoulder slope', () => {
        expect(() => shoulderSlopeGrade(undefined)).toThrow(
            /Missing 3DLOOK value for Shoulder slope/
        )
        expect(() => shoulderSlopeGrade(55)).toThrow(/plausible range/)
    })
})
