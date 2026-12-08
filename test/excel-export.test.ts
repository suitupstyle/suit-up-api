import ExcelJS from 'exceljs'
import { describe, expect, it } from 'vitest'

import { toFactoryCells } from '../src/modules/orders/mapping/factory-mapping'
import { ExcelService } from '../src/modules/orders/services/excel.service'
import { examplePerson } from './fixtures'

describe('factory booking sheet', () => {
    it('writes body measurements to the NET column and leaves FINISH empty', async () => {
        const updates = toFactoryCells(examplePerson(), 'BOOKING')
        const buffer = await new ExcelService().generateFromTemplate({
            templatePath: './templates/order.xlsx',
            storageBucket: 'unused',
            storageKey: 'unused',
            updates,
        })
        const wb = new ExcelJS.Workbook()
        await wb.xlsx.load(buffer as unknown as ArrayBuffer)
        const ws = wb.getWorksheet('BOOKING')!
        for (const u of updates) expect(ws.getCell(u.cellAddress).value).toBe(u.value)
        for (const u of updates.filter((c) => c.cellAddress.startsWith('N'))) {
            const finish = u.cellAddress.replace('N', 'Q')
            expect(ws.getCell(finish).value ?? null, finish).toBeNull()
        }
    })
})
