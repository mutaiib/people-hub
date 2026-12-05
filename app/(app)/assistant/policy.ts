import "server-only";
import type { PolicyDocument } from "@/components/onboarding/policy-dialog";
import { authorize } from "@/lib/auth/guard";
import { listPolicyDocuments } from "@/lib/data/assistant";

/**
 * The leave policy as HR saved it, for the policy dialog (006 Story 12 check 40): the new hire's
 * task and My leave. Read with the assistant's own policy grant (every role, as for the chat), so
 * the policy stays the assistant's data. Null when the guard refuses.
 */
export async function readPolicy(): Promise<PolicyDocument[] | null> {
  const gate = await authorize("assistant.read_policy", { kind: "none" });
  return gate.ok ? listPolicyDocuments(gate.grant) : null;
}
