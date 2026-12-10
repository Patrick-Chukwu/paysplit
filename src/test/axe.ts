import axe from "axe-core";
import { expect } from "vitest";

/*
 * jsdom does no layout, so axe cannot judge colour contrast; token contrast is
 * checked by hand. Components are rendered without the page's landmarks, so
 * the "content must be in a region" rule does not apply to them either.
 */
const RULES = { "color-contrast": { enabled: false }, region: { enabled: false } };

/** Fails the test with each violation's rule and offending markup. */
export async function expectNoAxeViolations(container: Element): Promise<void> {
  const results = await axe.run(container, { rules: RULES });
  const violations = results.violations.map(
    (violation) => `${violation.id}: ${violation.help}\n${violation.nodes.map((node) => `  ${node.html}`).join("\n")}`,
  );
  expect(violations).toEqual([]);
}
