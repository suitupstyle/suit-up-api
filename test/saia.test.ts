import MockAdapter from 'axios-mock-adapter'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { saia, softValidationMessages } from '../src/utils/saia'
import { examplePerson } from './fixtures'

const mock = new MockAdapter((saia as unknown as { client: never }).client)

describe('3DLOOK request', () => {
    afterEach(() => mock.reset())

    it('asks for all measurements and sends weight as a number', async () => {
        mock.onPost('/persons/').reply(201, {
            task_set_url: 'https://saia.test/api/v2/queue/4d563d3f-38ae-4b51-8eab-2b78483b153e/',
        })
        const res = await saia.createPerson({
            gender: 'male',
            height: 175,
            weight: 70.5,
            front_image: 'data:image/jpeg;base64,AAA',
            side_image: 'data:image/jpeg;base64,BBB',
        })
        const req = mock.history.post[0]
        expect(req.params).toEqual({ measurements_type: 'all' })
        const body = JSON.parse(req.data)
        expect(typeof body.weight).toBe('number')
        expect(body.height).toBe(175)
        expect(res.task_set_id).toBe('4d563d3f-38ae-4b51-8eab-2b78483b153e')
    })
})

describe('3DLOOK polling', () => {
    beforeEach(() => vi.useFakeTimers())
    afterEach(() => {
        vi.useRealTimers()
        mock.reset()
    })

    it('resolves with the person once the queue redirects to it', async () => {
        mock.onGet(/\/queue\//).replyOnce(200, {
            is_ready: false,
            is_successful: false,
            sub_tasks: [],
        })
        mock.onGet(/\/queue\//).replyOnce(200, examplePerson())
        const p = saia.checkQueueStatus('abc', 1000, 60_000)
        await vi.advanceTimersByTimeAsync(2500)
        await expect(p).resolves.toMatchObject({ id: 3 })
    })

    it('rejects when 3DLOOK reports the task failed', async () => {
        mock.onGet(/\/queue\//).reply(200, { is_ready: true, is_successful: false, sub_tasks: [] })
        const p = saia.checkQueueStatus('abc', 1000, 60_000)
        const assertion = expect(p).rejects.toThrow(/task failed/)
        await vi.advanceTimersByTimeAsync(1500)
        await assertion
    })

    it('gives up after the timeout instead of polling forever', async () => {
        mock.onGet(/\/queue\//).reply(200, { is_ready: false, is_successful: false, sub_tasks: [] })
        const p = saia.checkQueueStatus('abc', 1000, 5000)
        const assertion = expect(p).rejects.toMatchObject({ status: 504 })
        await vi.advanceTimersByTimeAsync(7000)
        await assertion
    })
})

describe('soft validation', () => {
    it('treats an empty string as no warnings (3DLOOK documented shape)', () => {
        expect(softValidationMessages(examplePerson())).toEqual([])
    })

    it('collects front and side warnings', () => {
        const p = examplePerson()
        p.front_params.soft_validation = { messages: ['Keep your head straight'] }
        p.side_params.soft_validation = { messages: 'Check your legs' }
        expect(softValidationMessages(p)).toEqual(['Keep your head straight', 'Check your legs'])
    })
})
