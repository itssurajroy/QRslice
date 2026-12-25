/**
 * Shared client-side MFA / AAL2 gate helper used by both SignInForm
 * (email/password) and _authenticated/route.tsx (OAuth / session restore)
 * so the two flows can never drift apart.
 */
export type MfaGateResult =
  | { status: "ok" }
  | { status: "required"; factorId: string }
  | { status: "error"; message: string };

export interface MinimalMfaClient {
  getAuthenticatorAssuranceLevel: () => Promise<{
    data: { currentLevel: string | null; nextLevel: string | null } | null;
    error: { message: string } | null;
  }>;
  listFactors: () => Promise<{
    data: { totp?: Array<{ id: string; status: string }> } | null;
    error: { message: string } | null;
  }>;
}

export async function checkMfaChallengeRequired(mfa: MinimalMfaClient): Promise<MfaGateResult> {
  const [aalRes, factorsRes] = await Promise.all([
    mfa.getAuthenticatorAssuranceLevel(),
    mfa.listFactors(),
  ]);

  const currentLevel = aalRes.data?.currentLevel ?? null;
  const nextLevel = aalRes.data?.nextLevel ?? null;
  const verifiedTotp = factorsRes.data?.totp?.find((f) => f.status === "verified");

  // If the session is already at AAL2, allow immediately.
  if (currentLevel === "aal2") {
    return { status: "ok" };
  }

  // Require challenge if EITHER Supabase reports nextLevel === "aal2"
  // OR a verified TOTP factor is directly present on the account.
  // Checking both prevents a race/stale JWT claim on fresh password sign-in
  // from skipping the 2FA popup.
  if (verifiedTotp?.id) {
    return { status: "required", factorId: verifiedTotp.id };
  }

  if (nextLevel === "aal2") {
    return {
      status: "error",
      message: "Two-factor verification could not be started. Please sign in again.",
    };
  }

  return { status: "ok" };
}
