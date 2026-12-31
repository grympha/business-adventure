# Business Adventure

A free, fictional CEO simulation. Build a company from startup to global enterprise. No real-money transactions.

The GitHub Pages game runs its simulation in the browser. Guest company saves stay on that device, and no account is required to play. Optional Google account play can sync your fictional account company save to Firebase while online; use Account → Cloud saves / Google to connect, review, or delete the cloud copy. Guest and account saves are separate. Download a local JSON backup under Data & install to transfer a company between browsers or devices; the backup download tool does not upload the file. Do not enter real personal or business information in a game save.

Deployment: Settings → Pages → Deploy from a branch → main → /(root).

## v1.2 Beta — CEO starter guide and simulation corrections

New companies can use the optional nine-step **Your first 90 days as CEO** guide or free play. The guide follows actual company decisions (planning, closing and reviewing months, staffing, winning a customer contract and funding a product). Skip individual steps or hide and resume in CEO journey; choices do not grant cash or change the economy. Existing companies are not enrolled automatically.

HQ fulfilment now requires Operations staff. Asset and staff capacity are displayed separately, and customer trust, morale and unmet demand have stronger effects on the Standard and Turnaround economies. Previous closed financial statements and saved cash are not recalculated. Future forecasts follow the new balance. Desktop navigation wraps, price adjustments scale with the industry, and emergency-funding restrictions and staffing bottlenecks are explained.

### Month controls

Close month is the primary action and immediately processes one month. Optional Auto-simulate shows a visible countdown and advances once per 8 or 4 seconds, depending on the selected pace. Auto-simulation stops for board decisions, cash crises, losses, customer delivery shortfalls, new resignation warnings or departures, and active guided-journey reviews. It also pauses when the app is hidden; it does not advance in the background.

## v1.3 — Monthly CEO briefing

After closing a month, the latest briefing gives the actual operating profit, closing cash and highest priority issue. Open the CEO report in Financials or choose a month from the ledger. It compares KPIs to the preceding closed month, reconciles the profit change by revenue and expense category, reconciles cash including pre-close cash movements and financing payments, and highlights delivery, contract, staffing and retention risks with links to the relevant management section. All recommendations use the selected month's recorded results. Older saves remain intact; unavailable historical fields are shown as missing rather than reconstructed. No simulation balance changes.

## v1.4 — Realistic business economy

- The Financials page has a working-capital dashboard: prompt payment, 30-day standard and 60-day extended terms for eligible HQ non-contract sales. Prompt payment trades acquisition for immediate cash; extended terms increase acquisition but defer collection. HQ contracts retain mode-specific 30/60-day billing, regardless of policy. Branch and subsidiary revenue settles immediately in this simplified model.
- Each invoice cohort is collected once. A mode-dependent share of scheduled collections may be one month late; Finance staffing reduces delays. The remaining balance is collected at the following close. No simulated bad-debt write-offs are included in this release.
- Cash reconciles as opening cash + operating profit − financing payments − new unpaid invoices + collections from prior invoices. Receivables are not cash or an additional expense. Historical statements and the CEO briefing include the actual invoice adjustment. Auto-simulation pauses when profit is positive but cash declines due to invoice timing.
- Market cycles affect new-customer demand; competitors respond to market share and relative prices. Input inflation affects group direct costs, HQ overhead and asset upkeep. HQ salary/benchmark increases occur after each 12-month simulated year and apply to the next month. Each industry has a deterministic, visible operating shock: subscription cancellations, food spoilage, supplier prices, screen downtime, fuel or compliance costs. The three difficulty modes differ in cost, trust, morale, credit exposure, delay, inflation and shock frequency.
- Existing v1.3 companies retain their cash, staff, current month and all prior actual reports. The economy starts from their next open month (no retroactive invoices or inflation). New backups validate the invoice ledger and cash reconciliation. Update both devices before transferring new-format saves to an older game client.

## v1.5 — Interactive headquarters

HQ now has six individually illustrated isometric rooms, actual occupied desks, department colour accents, warning indicators, forecast workload meters, team morale/payroll and a prioritized CEO attention box. Office tier and real seat capacity are always shown. The compact floor plan previews up to four real team members per room; the department roster contains every employee even in a large HQ. Select a room or employee to inspect it, recruit from vacant rooms, or drag desktop employee chips to another room. On phones, tap an employee and use Transfer. No automatic transfers or economic changes are introduced. Animation is cosmetic, active only during optional auto-simulation, and disabled when reduced motion is preferred. View-only selections do not write the save or advance time. Actual management actions use the existing engine.

## v1.6 — Global expansion & business resilience

- Cash, branch lifetime contribution and historical equity valuations preserve exact safe integers rather than silently truncating beyond RM1 billion. Unsafe values are rejected and the simulation stops before a close would exceed its supported range. Existing invalid saves remain recoverable as raw data.
- Branches have local operating assets (screens, vehicles, tables, stations or generic operating units) alongside staff limits. Opening includes starter capacity; asset upgrades are one-time decisions with recurring upkeep. Existing branches/subsidiaries receive equivalent installed assets without a retroactive cost. Local customer acquisition ramps, overhead increases with scale, local wages/rents are indexed, and persistent overload can lead to low morale and resignation. Coaching and investment are separate decisions.
- Subsidiaries have acquired infrastructure, local upkeep, operating limits and administrative costs. Branch/subsidiary sales now generate receivables under the selected payment policy. Existing invoice cohorts and historical financial statements remain unchanged.
- In a cash crisis, an invoice-backed advance provides 70% of outstanding invoices (up to RM100,000), only when it covers the shortfall, with a 3% fee and six-month cooldown. Invoice balances are not altered at drawdown. Collections pay the fee and principal once; repayments appear in financing and history. Fictional game financing only.

## v1.7 — CEO scenarios & legacy challenges

- The founder screen now offers the usual custom career plus five curated, deterministic scenarios (fictional, fixed capital, industry and difficulty): Cash Flow Rescue (8 trading months), People Turnaround (7), Win Back Customers (12), Bootstrapped Founder (12), and National Expansion (16). They use the real simulation and actual monthly-close metrics; targets must be met together before the deadline. The Bootstrapped Founder challenge ends if any external financing is accepted, even if the financing is repaid. Failing a challenge does not end the company unless the player chooses to close it. No cash rewards or altered global victory requirement.
- After Global Corporation victory, five optional earned legacy challenges track sustained profitability, delivery in all regions, healthy teams, debt-free cash reserves and profitable subsidiaries. Counters only advance on consecutive qualifying actual closes, reset on a missed condition, and stay earned forever once completed. Existing victories keep their exact original reports; achievement tracking starts prospectively. A gap from playing on an older cached client cannot award an untracked result or corrupt the active company; an active scenario is marked interrupted, and unfinished legacy streaks reset. Update both devices before playing new challenges.
- Exploring a new scenario no longer immediately clears the active save. Cancel returns to the original career; accepting a different career stores one local safety copy (download individual backup files to retain multiple careers permanently). Scenario and legacy results travel with verified game backups and the existing account save format. Regular careers can continue unchanged.
- CEO report/news show achievement results. Auto-play pauses when a challenge result is reached.
