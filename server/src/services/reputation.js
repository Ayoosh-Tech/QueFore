// Reputation counts a user's reports that were independently confirmed:
// another, different contributor reported the same queue level at the same
// location within CONFIRM_WINDOW_MIN. Repeat reports by the same person never count.

export const CONFIRM_WINDOW_MIN = 120;

export function confirmedCount(userReports, allReports) {
  let confirmed = 0;
  for (const mine of userReports) {
    const t = new Date(mine.createdAt).getTime();
    const hasIndependentMatch = allReports.some((other) => {
      if (String(other.location) !== String(mine.location)) return false;
      if (other.contributorKey === mine.contributorKey) return false;
      if (other.queueLevel !== mine.queueLevel) return false;
      return Math.abs(new Date(other.createdAt).getTime() - t) <= CONFIRM_WINDOW_MIN * 60000;
    });
    if (hasIndependentMatch) confirmed++;
  }
  return confirmed;
}
