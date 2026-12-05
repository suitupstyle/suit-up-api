import { HttpError } from '../../../utils/error'
import { MeasurementData, MeasurementEdit } from '../interfaces/measurement-data'

type Json = Record<string, unknown>

/** Lists every numeric leaf of a measurement object as `group.field` paths. */
function numericLeaves(obj: unknown, prefix = ''): Map<string, number> {
    const out = new Map<string, number>()
    if (!obj || typeof obj !== 'object') return out
    for (const [key, value] of Object.entries(obj as Json)) {
        const path = prefix ? `${prefix}.${key}` : key
        if (typeof value === 'number') out.set(path, value)
        else if (value && typeof value === 'object' && !Array.isArray(value)) {
            for (const [p, v] of numericLeaves(value, path)) out.set(p, v)
        }
    }
    return out
}

/** Fields that identify the scan and can never be changed by a customer. */
const LOCKED = new Set(['id', 'height'])

/**
 * Applies a customer's edited measurements on top of the current ones.
 *
 * Only numeric values that already exist in the scan can change, so a client
 * cannot replace the scan wholesale, add fields or change its identity. Each
 * change is returned as an edit record for the audit trail.
 */
export function applyMeasurementEdits(
    current: MeasurementData,
    incoming: unknown,
    now: Date = new Date()
): { data: MeasurementData; edits: MeasurementEdit[] } {
    const before = numericLeaves(current)
    const after = numericLeaves(incoming)
    const data = structuredClone(current) as unknown as Json
    const edits: MeasurementEdit[] = []

    for (const [path, to] of after) {
        if (!before.has(path) || LOCKED.has(path)) continue
        const from = before.get(path)!
        if (to === from) continue
        if (!Number.isFinite(to) || to <= 0) {
            throw new HttpError(422, `Measurement ${path} must be a positive number of cm`)
        }
        const keys = path.split('.')
        let node = data
        for (const k of keys.slice(0, -1)) node = node[k] as Json
        node[keys[keys.length - 1]] = to
        edits.push({ path, from, to, at: now.toISOString() })
    }

    return { data: data as unknown as MeasurementData, edits }
}
