import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm'

/**
 * Keeps the untouched 3DLOOK result next to the (customer-editable) measurement
 * data, plus a log of each edit, so every factory value can be traced back.
 */
export class AddRawMeasurementData1764900000000 implements MigrationInterface {
    private columns(): TableColumn[] {
        return [
            new TableColumn({ name: 'raw_measurement_data', type: 'jsonb', isNullable: true }),
            new TableColumn({ name: 'measurement_edits', type: 'jsonb', isNullable: true }),
        ]
    }

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.addColumns('preorders', this.columns())
        await queryRunner.addColumns('orders', this.columns())
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        for (const table of ['orders', 'preorders']) {
            await queryRunner.dropColumn(table, 'measurement_edits')
            await queryRunner.dropColumn(table, 'raw_measurement_data')
        }
    }
}
