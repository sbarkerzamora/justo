import { describe, expect, test } from "bun:test"
import { bonusInputSchema } from "../bonus/schema"
import { contractInputSchema } from "../contract/schema"
import { settlementInputSchema } from "../settlement/schema"
import { terminationInputSchema } from "../termination/schema"
import { vacationInputSchema } from "../vacations/schema"

const inputs = [
  {
    schema: settlementInputSchema,
    input: {
      countryCode: "ni",
      employeeName: "Ana",
      employerName: "Empresa",
      monthlySalary: 1000,
      frequency: "mensual",
      unusedVacationDays: 0,
      startDate: "2024-01-01",
      endDate: "2024-12-31",
      terminationCause: "renuncia",
      contractType: "indeterminado",
    },
  },
  {
    schema: vacationInputSchema,
    input: {
      countryCode: "ni",
      monthlySalary: 1000,
      startDate: "2024-01-01",
      endDate: "2024-12-31",
      usedVacationDays: 0,
    },
  },
  {
    schema: bonusInputSchema,
    input: {
      countryCode: "ni",
      monthlySalary: 1000,
      startDate: "2024-01-01",
      endDate: "2024-12-31",
    },
  },
  {
    schema: terminationInputSchema,
    input: {
      countryCode: "ni",
      monthlySalary: 1000,
      startDate: "2024-01-01",
      endDate: "2024-12-31",
      terminationCause: "renuncia",
      contractType: "indeterminado",
    },
  },
  {
    schema: contractInputSchema,
    input: {
      countryCode: "ni",
      celebrationPlace: "Managua",
      workerName: "Ana Perez",
      workerId: "12345",
      workerAddress: "Managua",
      employerName: "Empresa SA",
      employerId: "J12345",
      employerRepresentative: "Juan Perez",
      employerAddress: "Managua",
      jobTitle: "Contadora",
      jobDescription: "Contabilidad general",
      workLocation: "Managua",
      jornada: "diurna",
      contractType: "indeterminado",
      startDate: "2024-01-01",
      endDate: "2024-12-31",
      monthlySalary: 1000,
      paymentFrequency: "mensual",
      paymentMethod: "unidad_tiempo",
    },
  },
] as const

describe("legal date schemas", () => {
  test.each(inputs)("rejects impossible dates", ({ schema, input }) => {
    expect(schema.safeParse({ ...input, endDate: "2024-02-30" }).success).toBe(
      false
    )
  })

  test.each(inputs)("rejects reversed ranges", ({ schema, input }) => {
    expect(
      schema.safeParse({
        ...input,
        startDate: "2024-12-31",
        endDate: "2024-01-01",
      }).success
    ).toBe(false)
  })

  test.each(inputs)(
    "accepts leap-year boundary ranges",
    ({ schema, input }) => {
      expect(
        schema.safeParse({
          ...input,
          startDate: "2024-02-29",
          endDate: "2024-02-29",
        }).success
      ).toBe(true)
    }
  )
})
