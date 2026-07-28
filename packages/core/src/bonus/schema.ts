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

export const bonusInputSchema = z
  .object({
    countryCode: z.enum(countryCodes),
    monthlySalary: z.number().positive().finite(),
    startDate: calendarDateSchema,
    endDate: calendarDateSchema,
  })
  .refine(({ startDate, endDate }) => isOrderedDateRange(startDate, endDate), {
    message: "La fecha final no puede ser menor que la fecha de inicio",
    path: ["endDate"],
  })

export type BonusInputPayload = z.infer<typeof bonusInputSchema>
