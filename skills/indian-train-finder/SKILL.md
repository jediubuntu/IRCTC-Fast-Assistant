---
name: indian-train-finder
description: Find the top 3 Indian Railways direct and multi-train split options (with safe transfer buffers, RAC/chart-time checks, and Tatkal backup timings) on Confirmtkt. Use when a user asks to find train tickets, waitlisted confirmation odds, nearby boarding/destination alternates, or 2-train split routes in India.
---

# Indian Train Finder (Direct + Multi-Split)

Find the **top 3 realistic train options** (direct and/or 2-train split) across the user's travel window, nearby boarding stations, and nearby destination terminals—presented in **clean markdown tables** (never long paragraphs).

## 1. Gather Inputs (from user prompt)
Extract or ask briefly if missing:
- **Origin & alternate boarding stations** (e.g., Kanpur `CNB`/`GOY` + Jhansi `VGLJ`, Prayagraj `PRYJ`/`PCOI`/`SFG`)
- **Destination & nearby terminals** (e.g., Bengaluru `SBC`, `YPR`, `SMVB`, `KJM`, `BNC`, `YNK`)
- **Date window** (e.g., next 3–4 days)
- **Class preference** (default: AC `3A`/`2A`/`3E`/`1A`/`CC` first; include `SL` only if AC has no good options)
- **Max splits** (default: direct + 2-train split)

## 2. Live Search Workflow
1. Delegate browser inspection to the `browser` subagent on `https://www.confirmtkt.com/rbooking/` (or IRCTC) if Chrome remote debugging is available.
   - **Safety:** Do NOT log in, click Book, or enter payment details. Stop and report immediately if blocked by a CAPTCHA or login wall.
2. **Search Direct trains first** across every date and origin/destination pair. Record train number, name, departure/arrival times, duration, rating, class, exact `AVL`/`RAC`/`WL` number, `%` chance, fare, and whether Confirmtkt shows the green shield (`Confirm or 3X Refund*`).
3. **Search 2-train Split options** whenever direct trains are waitlisted or low-chance:
   - Pick major intermediate rail hubs along the corridor (e.g., for North → South: `SC` Secunderabad, `BPL`/`RKMP` Bhopal, `NGP` Nagpur, `MAS`/`PER` Chennai, `PUNE` Pune, `BZA` Vijayawada).
   - Check **Leg 1** (origins → hub) for the travel date window.
   - Check **Leg 2** (hub → destination terminals) for the matching arrival date(s).
   - Pair legs only if they satisfy the **safe buffer rule** below.

## 3. Buffer, Risk & Indian Railways Rules (Mandatory)
Apply these checks before ranking any option:

- **Transfer buffer rule:**
  - Same station: **minimum 2.5–4 hours** buffer between Leg 1 arrival and Leg 2 departure.
  - Different stations in the same city (e.g., `RKMP` ↔ `BPL`, `MAS` ↔ `PER`): **minimum 4+ hours** buffer and explicitly flag the transfer.
  - **Special train rule (`04xxx`):** Low priority; routinely delayed **4–10+ hours**.
    - Avoid as **Leg 1** unless the buffer is very large (overnight / 8+ hrs).
    - Acceptable as **Leg 2** (delay on Leg 2 only increases boarding buffer, though arrival is late).
- **RAC & `1A` rules:**
  - **`1A` (First AC)** has **NO RAC** and **NO Tatkal quota** (~24 berths per coach). Flag as higher risk even at low `WL` numbers (e.g., `WL 2`–`WL 10`).
  - **`2A`, `3A`, `3E`, `SL`** have **RAC** safety net (guaranteed boarding to share a berth).
- **Chart preparation time:**
  - Verify the train's **originating station** and departure time (not just the user's boarding station).
  - Trains departing **before 14:00** from their originating station typically prepare the first chart the **previous evening (~20:00–23:30)**—which is useful when travelling to an alternate boarding station.
  - Otherwise, first chart prepares ~4 hours before departure from the originating station.
- **Tatkal & Premium Tatkal (`PT`) backup:**
  - **AC (`2A`, `3A`, `3E`, `CC`)** opens at **10:00 AM sharp**, 1 day before the train's originating departure date.
  - **Non-AC (`SL`)** opens at **11:00 AM sharp**.
  - **Regular Tatkal:** Fixed surcharge; can issue `TQWL` (refunded minus clerkage if unconfirmed).
  - **Premium Tatkal (`PT`):** Dynamic pricing (2×–3×); **confirmed only** (no `WL`/`RAC`).
  - Confirmed Tatkal & `PT` tickets give **₹0 refund** on cancellation.
- **Confirmtkt paid add-ons (brief reminder if shown):**
  - **"Confirm or 3X Refund*"** requires paying a non-refundable extra fee; only **1X** is cash refund and **2X** is a short-expiry travel voucher; **any partial confirmation/RAC disqualifies** the voucher.
  - **"Free Cancellation (FCF)"** only refunds **base fare** if cancelled before chart prep or 4 hrs prior (whichever is earlier).

## 4. Required Output Format (Tables Only)
Keep the response crisp and scannable with **at most 3 short tables**:

### Table 1: Top 3 Recommended Options
Rank the **best 3 options overall** (mix of best confirmed/split, fastest/RAC-backed, and cheapest/backup):
| Rank | Type | Date | Route & Train(s) | Class & Status | Total Fare | Key Risk / Note |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |

### Table 2: Split / Alternative Details (Leg-by-Leg)
Only for 2-train split options (include exact buffer & station transfer warning):
| Option | Leg 1 (Date, Train, Route, Time, Status, Fare) | Buffer | Leg 2 (Date, Train, Route, Time, Status, Fare) | Verdict |
| :--- | :--- | :--- | :--- | :--- |

### Table 3: Tatkal Backup & Chart Timing
| Travel Date | Tatkal Booking Window (AC 10:00 AM / SL 11:00 AM) | Chart Prep (Top Pick) |
| :--- | :--- | :--- |

End with a 1-line **Verdict** naming the single best move to make right now.
