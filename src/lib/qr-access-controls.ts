/**
 * Phase 3: Dynamic QR access-control evaluation (pure, server-safe).
 * Password hashing uses Web Crypto SHA-256 with salt for portability across
 * Node and edge runtimes; callers store `${salt}:${hash}`.
 */

export interface QrAccessPolicy {
  isActive: boolean;
  passwordHash?: string | null;
  oneTime?: boolean;
  expiresAt?: string | null;
  maxScans?: number | null;
  scanCount: number;
  scanAlertEmailEnabled?: boolean;
}

export type QrAccessDecision =
  | { allowed: true }
  | {
      allowed: false;
      reason: "inactive" | "expired" | "scan_limit" | "one_time_used" | "password_required";
    };

export function evaluateQrAccess(
  policy: QrAccessPolicy,
  options: { now?: Date; passwordVerified?: boolean } = {},
): QrAccessDecision {
  if (!policy.isActive) return { allowed: false, reason: "inactive" };

  const now = options.now ?? new Date();
  if (policy.expiresAt) {
    const exp = new Date(policy.expiresAt);
    if (!Number.isNaN(exp.getTime()) && now.getTime() >= exp.getTime()) {
      return { allowed: false, reason: "expired" };
    }
  }

  if (policy.oneTime && policy.scanCount >= 1) {
    return { allowed: false, reason: "one_time_used" };
  }

  if (
    typeof policy.maxScans === "number" &&
    policy.maxScans > 0 &&
    policy.scanCount >= policy.maxScans
  ) {
    return { allowed: false, reason: "scan_limit" };
  }

  if (policy.passwordHash && !options.passwordVerified) {
    return { allowed: false, reason: "password_required" };
  }

  return { allowed: true };
}
