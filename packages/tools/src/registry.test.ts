import { describe, expect, test } from "bun:test"

import {
  getAvailableToolBySlug,
  getAvailableTools,
  getToolById,
  getToolBySlug,
  getToolIdBySlug,
  getTools,
  isCalculationToolId,
  isToolId,
  type ToolId,
} from "./registry"

describe("tools registry", () => {
  test("includes settlement", () => {
    expect(getTools().some((tool) => tool.id === "settlement")).toBe(true)
  })

  test("finds settlement by slug", () => {
    const tool = getToolBySlug("liquidacion-laboral")

    expect(tool?.id).toBe("settlement")
    expect(tool?.availability).toBe("available")
  })

  test("returns only available tools", () => {
    expect(getAvailableTools().every((tool) => tool.availability === "available")).toBe(true)
    expect(getAvailableTools().map((tool) => tool.id)).toEqual([
      "settlement",
      "vacations",
      "salary-net",
      "bonus",
      "preaviso",
      "termination-simulator",
      "contract",
    ])
  })

  test("finds vacations by slug", () => {
    const tool = getToolBySlug("vacaciones")

    expect(tool?.id).toBe("vacations")
    expect(tool?.availability).toBe("available")
    expect(tool?.countrySupport).toContain("ni")
    expect(tool?.countrySupport.length).toBe(11)
  })

  test("exposes canonical IDs and typed ID/slug lookups", () => {
    const toolId: ToolId = getToolIdBySlug("simulador-terminacion")

    expect(toolId).toBe("termination-simulator")
    expect(getToolById(toolId)).toBe(getAvailableToolBySlug("simulador-terminacion"))
    expect(isToolId("preaviso")).toBe(true)
    expect(isToolId("termination")).toBe(false)
  })

  test("reports calculation capability from the canonical definition", () => {
    expect(isCalculationToolId("preaviso")).toBe(true)
    expect(isCalculationToolId("contract")).toBe(false)
  })
})
