# QueFore Trust Model

QueFore shows community-reported queue information. This document explains how a
location's confidence level is calculated, so the rules can be checked and challenged.
The logic lives in `server/src/services/confidence.js`.

## What is evaluated

1. **Freshness.** Each report loses half its influence every 90 minutes. Reports older
   than 6 hours expire completely and no longer count.
2. **Independent contributors.** Each person (or anonymous browser) counts once. If the
   same contributor reports several times, only their most recent report counts. Repeated
   reports cannot inflate confidence.
3. **Agreement.** The queue level with the most weighted support is the current status.
   Agreement is the share of weight behind that level.
4. **Conflict.** Two or more independent contributors with agreement below 60% are
   flagged as conflicting.
5. **Anonymous weight.** Anonymous reports count for half as much as signed-in reports.

## Confidence levels

| Level  | When it applies |
|--------|-----------------|
| Low    | Only one person reported, reports conflict, or reports are old. |
| Medium | Recent reports from more than one person, mostly agreeing. |
| High   | At least four independent people, 75%+ agreement, latest report within 90 minutes. |

## Rules that protect travellers

- A location with **no recent reports** is shown as "No recent reports". It is never
  treated as a short queue.
- Ties resolve to the **more crowded** level, so split evidence never hides a long queue.
- Alternatives are recommended only when they are **less crowded than the location being
  viewed**, have **medium or high** confidence, and lie within **15 km**.
- QueFore never says information is verified. All reports are community reports.

## Reputation

A signed-in user's report is "independently confirmed" when a different contributor
reports the same level at the same place within two hours. Reputation is a count of
confirmed reports. It is shown on the profile page and is not a public score.

## Known limitations

- Anonymous contributors are identified by a hash of IP address and browser. People on
  one shared network with the same browser may share an identity.
- Confidence is only as good as the reports. Early in the pilot most locations will have
  low confidence, which is intentional.
- Weights and thresholds are sensible defaults chosen for a pilot. They should be reviewed
  with real data before being relied on.
