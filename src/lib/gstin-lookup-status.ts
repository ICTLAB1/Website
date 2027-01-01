/**
 * Whether a status word means the registration is currently good to trade with.
 *
 * Compared against the one word that means yes, not against a list of the ones that mean no: a
 * provider inventing a new failure state reads as "not active", the safe direction.
 */
export function registrationIsActive(status: string | null): boolean {
  return status?.trim().toLowerCase() === "active";
}
