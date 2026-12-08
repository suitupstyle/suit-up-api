import { RequestHandler } from 'express'

import { SuccessResponse } from '../../../utils/response'
import { Preorder } from '../entities/preorder'
import { PreorderService } from '../services/preorders.service'
import { CreatePreorderDTO } from '../validators/create‑preorder.schema'
import { MeasurePreorderDTO } from '../validators/measure‑preorder.schema'
import { UpdatePreorderDTO } from '../validators/update‑preorder.schema'

const service = new PreorderService()

export const createPreorder: RequestHandler<{}, {}, CreatePreorderDTO> = async (req, res, next) => {
    try {
        const { itemIds } = req.body
        const preorder = await service.create(itemIds)

        const payload: SuccessResponse<Preorder> = {
            data: preorder,
        }
        res.status(201).json(payload)
        return
    } catch (err: unknown) {
        return next(err)
    }
}

export const measurePreorder: RequestHandler<{ id: string }, {}, MeasurePreorderDTO> = async (
    req,
    res,
    next
) => {
    try {
        const preorder = await service.findByIdOrFail(req.params.id)
        const updated = await service.update(preorder, req.body)
        const measured = await service.measure(updated)

        const payload: SuccessResponse<Preorder> = {
            data: measured,
        }

        res.status(200).json(payload)
        return
    } catch (err: unknown) {
        return next(err)
    }
}

export const updatePreorder: RequestHandler<{ id: string }, {}, UpdatePreorderDTO> = async (
    req,
    res,
    next
) => {
    try {
        const preorder = await service.findByIdOrFail(req.params.id)
        const updated = await service.update(preorder, req.body)

        const payload: SuccessResponse<Preorder> = {
            data: updated,
        }

        res.status(200).json(payload)
        return
    } catch (err: unknown) {
        return next(err)
    }
}
