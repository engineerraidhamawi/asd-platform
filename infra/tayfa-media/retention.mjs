// Trusted server times in milliseconds. This guard never grants access by itself.
export function mediaWindow({collectedAt, now, consentActive, assignedSpecialist}) {
  if (![collectedAt,now].every(Number.isSafeInteger) || collectedAt <= 0 || now < collectedAt)
    throw new RangeError('Invalid collection or server time')
  const purgeAt = collectedAt + 90 * 86400000
  if (!Number.isSafeInteger(purgeAt)) throw new RangeError('Invalid expiry')
  const allow = assignedSpecialist === true && consentActive === true && now < purgeAt
  return {purgeAt, allow, expiresAt: allow ? Math.min(now + 60000,purgeAt) : null}
}
