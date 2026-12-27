import axe from "axe-core";

export async function expectNoAxeViolations(
  container: HTMLElement = document.body,
): Promise<void> {
  const results = await axe.run(container, {
    runOnly: {
      type: "tag",
      values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
    },
  });

  const summary = results.violations.map((violation) => ({
    id: violation.id,
    impact: violation.impact,
    help: violation.help,
    nodes: violation.nodes.map((node) => node.target),
  }));

  if (summary.length > 0) {
    throw new Error(`axe-core encontró infracciones:\n${JSON.stringify(summary, null, 2)}`);
  }
}
