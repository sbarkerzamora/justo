import { z } from "zod"

const CALENDAR_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/

export const isValidCalendarDate = (value: string): boolean => {
  const match = CALENDAR_DATE_PATTERN.exec(value)
  if (!match) return false

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (month < 1 || month > 12 || day < 1) return false

  const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)
  const daysInMonth = [
    31,
    leapYear ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ]
  return day <= daysInMonth[month - 1]!
}

export const calendarDateSchema = z.string().refine(isValidCalendarDate, {
  message: "Debe ser una fecha calendario valida en formato YYYY-MM-DD",
})

export const isOrderedDateRange = (
  startDate: string,
  endDate: string
): boolean =>
  isValidCalendarDate(startDate) &&
  isValidCalendarDate(endDate) &&
  startDate <= endDate

export const parseDateRange = (
  startDate: string,
  endDate: string
): { start: Date; end: Date } => {
  if (!isValidCalendarDate(startDate) || !isValidCalendarDate(endDate)) {
    throw new Error("Fechas invalidas")
  }
  if (endDate < startDate) {
    throw new Error("La fecha final no puede ser menor que la fecha de inicio")
  }

  return {
    start: new Date(`${startDate}T00:00:00.000Z`),
    end: new Date(`${endDate}T00:00:00.000Z`),
  }
}
