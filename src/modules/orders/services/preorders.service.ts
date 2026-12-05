import { In, Repository } from 'typeorm'

import { AppDataSource } from '../../../database/data-source'
import { HttpError } from '../../../utils/error'
import logger from '../../../utils/logger'
import { saia, softValidationMessages } from '../../../utils/saia'
import { Item } from '../../items/entities/item'
import { Preorder } from '../entities/preorder'
import { MeasurementData } from '../interfaces/measurement-data'
import { UpdatePreorderDTO } from '../validators/update‑preorder.schema'

import { applyMeasurementEdits } from './measurement-edits'

export class PreorderService {
    private readonly preorderRepo: Repository<Preorder>
    private readonly itemRepo: Repository<Item>

    constructor() {
        this.preorderRepo = AppDataSource.getRepository(Preorder)
        this.itemRepo = AppDataSource.getRepository(Item)
    }

    async create(itemIds: number[]): Promise<Preorder> {
        if (itemIds.length === 0) {
            throw new HttpError(400, 'No item IDs provided')
        }

        const items = await this.itemRepo.find({
            where: { id: In(itemIds) },
        })
        if (items.length !== itemIds.length) {
            throw new HttpError(422, 'Invalid item IDs provided')
        }

        const preorder = this.preorderRepo.create({ items })

        return this.preorderRepo.save(preorder)
    }

    async findById(id: string): Promise<Preorder | null> {
        return this.preorderRepo.findOne({
            where: { id },
            relations: ['items'],
        })
    }

    async findByIdOrFail(id: string): Promise<Preorder> {
        const preorder = await this.findById(id)
        if (!preorder) {
            throw new HttpError(404, 'Preorder not found')
        }
        return preorder
    }

    async update(preorder: Preorder, data: UpdatePreorderDTO): Promise<Preorder> {
        preorder.gender = data.gender
        preorder.height = data.height
        preorder.weight = data.weight
        preorder.frontImage = data.frontImage
        preorder.sideImage = data.sideImage

        // Measurements only ever come from 3DLOOK. A customer may adjust existing
        // values, and each adjustment is logged; the raw scan is never touched.
        if (data.measurementData && preorder.measurementData) {
            const { data: edited, edits } = applyMeasurementEdits(
                preorder.measurementData,
                data.measurementData
            )
            preorder.measurementData = edited
            preorder.measurementEdits = [...(preorder.measurementEdits ?? []), ...edits]
        }

        return this.preorderRepo.save(preorder)
    }

    async measure(preorder: Preorder): Promise<Preorder> {
        const { gender, height, weight, frontImage, sideImage } = preorder
        if (!gender || !height || weight == null || !frontImage || !sideImage) {
            throw new HttpError(400, 'Gender, height, weight and both photos are required')
        }

        let person: MeasurementData
        try {
            const result = await saia.createPerson({
                gender,
                height,
                weight: Math.round(weight * 10) / 10,
                front_image: frontImage,
                side_image: sideImage,
            })

            person = await saia.getQueueResults(result.task_set_id)
        } catch (err: unknown) {
            const e = err as { status?: number; response?: { status?: number }; message?: string }
            const status = e.status ?? e.response?.status
            if (status === 422)
                throw new HttpError(422, 'One or both of the taken photos could not be processed.')

            throw new HttpError(status ?? 502, `3DLOOK integration failed: ${e.message}`)
        }

        // 3DLOOK flags photos it measured but considers unreliable (head tilt,
        // hands position, partial body). Those results must not reach the factory.
        const warnings = softValidationMessages(person)
        if (warnings.length > 0) {
            logger.warn('3DLOOK soft validation rejected scan', {
                preorderId: preorder.id,
                personId: person.id,
                warnings,
            })
            throw new HttpError(422, `Please retake your photos: ${warnings.join('; ')}`)
        }

        preorder.rawMeasurementData = person
        preorder.measurementData = structuredClone(person)
        preorder.measurementEdits = []

        return this.preorderRepo.save(preorder)
    }
}
