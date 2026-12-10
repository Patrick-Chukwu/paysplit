/** The four outcomes a split run, or one rule within it, is shown as. */
export type RunStatus = "successful" | "partially_completed" | "failed" | "pending";

/*
 * The API's run and transfer status strings have not been sampled: running a
 * split needs KYC. The spec mentions "processing" for beneficiary transfers
 * that finish later, and "skipped" rules. Values are read by keyword until
 * the real ones are confirmed; anything unrecognised shows as pending, so an
 * unknown value never looks like a success.
 */
export function toRunStatus(raw: string | null | undefined): RunStatus {
  const value = (raw ?? "").trim().toLowerCase();
  if (/partial/.test(value)) return "partially_completed";
  if (/fail|error|reject|revers/.test(value)) return "failed";
  if (/^(success|successful|succeeded|completed|complete|done)$/.test(value)) return "successful";
  return "pending";
}

export const RUN_STATUS_LABELS: Record<RunStatus, string> = {
  successful: "Successful",
  partially_completed: "Partially completed",
  failed: "Failed",
  pending: "Pending",
};
