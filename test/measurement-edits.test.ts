import { describe, expect, it } from 'vitest'

import { applyMeasurementEdits } from '../src/modules/orders/services/measurement-edits'
import { examplePerson } from './fixtures'

const now = new Date('2026-12-05T00:00:00Z')

describe('customer measurement edits', () => {
    it('applies a change and logs it, leaving the original untouched', () => {
        const scan = examplePerson()
        const incoming = structuredClone(scan)
        incoming.volume_params.chest = 98
        const { data, edits } = applyMeasurementEdits(scan, incoming, now)
        expect(data.volume_params.chest).toBe(98)
        expect(scan.volume_params.chest).toBe(102.92)
        expect(edits).toEqual([
            { path: 'volume_params.chest', from: 102.92, to: 98, at: now.toISOString() },
        ])
    })

    it('rejects a blank field saved as 0', () => {
        const scan = examplePerson()
        const incoming = structuredClone(scan)
        incoming.front_params.sleeve_length = 0
        expect(() => applyMeasurementEdits(scan, incoming, now)).toThrow(/positive/)
    })

    it('ignores new fields and identity changes', () => {
        const scan = examplePerson()
        const incoming = structuredClone(scan) as unknown as Record<string, any>
        incoming.id = 999
        incoming.volume_params.invented = 50
        const { data, edits } = applyMeasurementEdits(scan, incoming, now)
        expect(edits).toEqual([])
        expect(data.id).toBe(3)
        expect((data.volume_params as any).invented).toBeUndefined()
    })
})
