import { z } from "zod"
import { calendarDateSchema, isOrderedDateRange } from "../shared/dates"

const countryCodes = [
  "ni",
  "gt",
  "hn",
  "sv",
  "cr",
  "pa",
  "mx",
  "co",
  "pe",
  "ar",
  "cl",
] as const

export const vacationInputSchema = z
  .object({
    countryCode: z.enum(countryCodes),
    monthlySalary: z.number().positive().finite(),
    startDate: calendarDateSchema,
    endDate: calendarDateSchema,
    usedVacationDays: z.number().int().min(0).max(365),
    seniorityYears: z.number().min(0).optional(),
  })
  .refine(({ startDate, endDate }) => isOrderedDateRange(startDate, endDate), {
    message: "La fecha final no puede ser menor que la fecha de inicio",
    path: ["endDate"],
  })

export type VacationInputPayload = z.infer<typeof vacationInputSchema>
