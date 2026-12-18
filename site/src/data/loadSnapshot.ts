import type { z } from "zod";

function formatIssue(issue: z.ZodIssue) {
  const path = issue.path.length ? issue.path.join(".") : "(root)";
  const expected =
    "expected" in issue && typeof issue.expected !== "undefined"
      ? ` expected=${String(issue.expected)}`
      : "";
  const received =
    "received" in issue && typeof issue.received !== "undefined"
      ? ` received=${String(issue.received)}`
      : "";
  return `${path}: ${issue.message}${expected}${received}`;
}

export class SnapshotValidationError extends Error {
  issues: z.ZodIssue[];
  dashboardId: string;

  constructor(dashboardId: string, issues: z.ZodIssue[]) {
    super(
      `Snapshot validation failed for ${dashboardId}. ${issues.length} issue(s) found.\n` +
        issues.map(formatIssue).join("\n"),
    );
    this.name = "SnapshotValidationError";
    this.issues = issues;
    this.dashboardId = dashboardId;
  }
}

export function getSnapshot<T>(dashboardId: string, schema: z.ZodType<T>, raw: unknown) {
  const parsed = schema.safeParse(raw);
  if (parsed.success) return { data: parsed.data, error: null };
  const error = new SnapshotValidationError(dashboardId, parsed.error.issues);
  if (import.meta.env.PROD) throw error;
  console.error(error);
  return { data: null, error };
}
