import personMock from '../src/mocks/saia-person.json'
import { MeasurementData } from '../src/modules/orders/interfaces/measurement-data'

/** 3DLOOK's documented example person (also used by the dev mock). */
export function examplePerson(): MeasurementData {
    return structuredClone(personMock) as unknown as MeasurementData
}
