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

const terminationCauses = [
  "renuncia",
  "despido_justificado",
  "despido_injustificado",
  "mutuo_acuerdo",
  "fin_plazo",
  "obra_terminada",
  "jubilacion",
  "fallecimiento",
] as const

const contractTypes = [
  "indeterminado",
  "plazo_fijo",
  "obra_determinada",
  "temporada",
  "periodo_prueba",
] as const

export const terminationInputSchema = z
  .object({
    countryCode: z.enum(countryCodes),
    monthlySalary: z.number().positive().finite(),
    startDate: calendarDateSchema,
    endDate: calendarDateSchema,
    terminationCause: z.enum(terminationCauses),
    contractType: z.enum(contractTypes),
    noticeGivenInWriting: z.boolean().optional(),
  })
  .refine(({ startDate, endDate }) => isOrderedDateRange(startDate, endDate), {
    message: "La fecha final no puede ser menor que la fecha de inicio",
    path: ["endDate"],
  })

export type TerminationInputPayload = z.infer<typeof terminationInputSchema>
