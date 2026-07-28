import { describe, expect, test } from "bun:test"
import { calendarDateSchema, isOrderedDateRange, parseDateRange } from "./dates"

describe("calendar date validation", () => {
  test.each(["2023-02-29", "2024-02-30", "2024-04-31", "2024-13-01"])(
    "rejects impossible date %s",
    (date) => {
      expect(calendarDateSchema.safeParse(date).success).toBe(false)
      expect(() => parseDateRange(date, "2024-12-31")).toThrow()
    }
  )

  test.each(["2000-02-29", "2024-02-29"])("accepts leap date %s", (date) => {
    expect(calendarDateSchema.safeParse(date).success).toBe(true)
  })

  test("rejects a non-leap century", () => {
    expect(calendarDateSchema.safeParse("1900-02-29").success).toBe(false)
  })

  test.each(["2024-01-31", "2024-04-30", "2024-12-31"])(
    "accepts boundary-valid date %s",
    (date) => {
      expect(calendarDateSchema.safeParse(date).success).toBe(true)
    }
  )

  test("accepts same-day ranges and rejects reversed ranges", () => {
    expect(isOrderedDateRange("2024-06-30", "2024-06-30")).toBe(true)
    expect(isOrderedDateRange("2024-07-01", "2024-06-30")).toBe(false)
    expect(() => parseDateRange("2024-07-01", "2024-06-30")).toThrow()
  })
})
