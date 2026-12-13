import { describe, expect, it } from "vitest";
import { apiSplitRule as apiRule } from "@/test/fixtures/split-rules";
import { splitRuleSchema, toExistingRule } from "./schemas";

describe("toExistingRule", () => {
  it("turns the API's percent into hundredths, the unit the allocation maths uses", () => {
    expect(toExistingRule(splitRuleSchema.parse({ ...apiRule, value: 12.5 }))).toMatchObject({ method: "percentage", amount: 1250, destinationId: "wallet-1" });
  });

  it("keeps a fixed rule's kobo as they are", () => {
    expect(toExistingRule(splitRuleSchema.parse({ ...apiRule, method: "fixed", value: 3000000 }))).toMatchObject({ method: "fixed", amount: 3000000 });
  });
});
