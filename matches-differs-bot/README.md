# Matches / Differs Cold-Digit Bot (Volatility 75 (1s))

Part of the site: [home](../index.html) · [strategy research](../strategy-research/index.html)

A standalone trading bot that talks directly to Deriv's current trading API
(`api.derivws.com`, signed in with a Personal Access Token). It works with demo and real options accounts.
The old `ws.derivws.com` v3 API is still selectable as "Legacy", but Deriv now refuses most connections to it.

## Strategy
1. Streams **Volatility 75 (1s) Index** (`1HZ75V`) ticks and keeps the last 1000 last-digits.
2. On every tick it computes each digit's frequency. When a digit is between **8.0% and 8.3%**
   (both adjustable: *Entry min %* / *Entry max %*), it **trades that digit immediately**.
   If two or more digits are in that range, it picks the one with the **lowest %** and keeps trading (no pause).
3. Each signal gets **at most 5 runs** (*Max runs per signal*) on that digit (**Differs** by default, or **Matches**),
   each lasting **2 ticks**. If the digit rises **above the stop %** (*Stop runs when digit > %*, default 8.3, editable, at least the entry max), the runs pause (an open contract still settles);
   if it comes back into range before another digit signals, the same signal carries on from where it stopped,
   so one digit never gets more than 5 runs in a row.
4. After its 5 runs, that digit is skipped until a **different digit** reaches the range
   (*After max runs, wait for a different digit*). The bot keeps running the whole time.
   Once another digit has had its turn, the first one can signal again.
5. **Logs**: each signal starts with a `════ Signal #n ════` header, and each trade logs `▶ Signal #n run k/5: bought…`
   then `✔ WON` / `✖ LOST` with the exit digit and total P/L. *Auto-clear log* wipes the log at each new signal
   (default), at each run, or never.
6. **Stop loss** and **take profit** apply to session P/L. The stop loss is strict: a trade whose stake
   could push the loss past the limit is never placed.

## Martingale
- **Auto-recover losses** (default): after a loss, the next stake is sized so that one win pays back every
  unrecovered loss plus a normal profit. Differs pays only 9% of the stake, so recovering a 1.00 loss needs
  about a 12.10 stake, and a second loss in a row needs about 146. Set **Max stake** and **Stop loss** with that in mind.
- **Multiply by ×**: classic martingale (previous stake × multiplier). On Differs, doubling does not recover losses.
- **Off**: always the base stake.

After a loss, the martingale trade is placed on the **very next tick**, whatever the entry rules say
(range, digit above max %). It pauses any runs in progress (martingale trades don't count towards the 5), and repeats after each loss until
the losses are won back; then the bot returns to normal scanning. *Martingale digit* picks the digit:
the same digit as the lost trade (default) or the coldest digit at that moment. Stop loss and max stake still apply.

## Editable settings (in the page, saved in your browser)
Entry min/max %, single-digit rule, ticks analysed, runs per signal, duration (ticks), contract (Matches/Differs), stake,
martingale multiplier (1 = off), max stake, stop loss, take profit, symbol, app ID.

## How to run
1. Create a **Personal Access Token** (`pat_…`) with the **trade** scope in your Deriv account.
   Deriv also requires an **App ID** with a PAT: if the default (1089) is refused, register a free app at
   https://developers.deriv.com and enter its App ID.
2. Open `index.html` in a browser (keep `strategy.js` in the same folder).
3. Choose **Connection: New Deriv API**, paste the token, pick **Demo** or **Real**, check the settings,
   then press **Start**. Press **Stop** any time.
   If it can't find your account automatically, type the account ID (e.g. `DOT…`) into **Account ID**.

Test on a **demo account** first. Matches/Differs results are random, and no setting guarantees profit.

The **Clear log**, **Clear trades** and **Clear all & reset stats** buttons tidy the screen; the last one also
resets P/L and counters, so stop loss / take profit count from zero again.

## Backtest (24 h of real V75 (1s) ticks, 86,412 ticks, Dec 2026)
| What | Result |
|---|---|
| Differs win rate on the bot's signal (exactly one digit in 8.0–8.3%) | **89.84 %** (18,495 signals) |
| Differs win rate on any digit, any time | 90.00 % |
| Win rate needed to break even (Deriv pays 1.09 per 1.00 staked) | **91.74 %** |

Digits are random and independent, so a "cold" digit is not less likely to come next, and each trade
loses about 2 % of its stake on average. Martingale changes *how* you lose, not *whether*:
unlimited auto-recover won small in 10 of 11 two-hour sessions, then lost ~160 in one, and over the
whole day once needed a 21,529 stake.

What keeps losses smallest (all adjustable in the page):
- **Martingale off**, or **Max martingale trades = 1** (default) so a losing streak is capped.
- **Stop after losses in a row** (default 3), a tight **Stop loss**, a modest **Take profit**.
- **Fewer runs per signal** and the **minimum stake** — expected loss grows with every trade placed.
- The **Win rate** box shows your live rate against the break-even rate.
