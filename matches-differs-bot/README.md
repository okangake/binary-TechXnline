# Matches / Differs Cold-Digit Bot (Volatility 75 (1s))

A standalone trading bot that talks directly to the official Deriv WebSocket API
(`wss://ws.derivws.com/websockets/v3`). It works with any current Deriv account (demo or real).

## Strategy
1. Streams **Volatility 75 (1s) Index** (`1HZ75V`) ticks and keeps the last 1000 last-digits.
2. On every tick it computes each digit's frequency. When any digit is at **≤ 8.3%**, it takes
   the coldest one and **trades immediately**.
3. Each signal fires **5 runs** in a row on that digit (**Differs** by default, or **Matches**), each lasting **2 ticks**.
4. Then it goes back to scanning for the next signal.
5. **Stop loss** and **take profit** apply to session P/L. The stop loss is strict: a trade whose stake
   could push the loss past the limit is never placed.

## Editable settings (in the page, saved in your browser)
Trigger %, ticks analysed, runs per signal, duration (ticks), contract (Matches/Differs), stake,
martingale multiplier (1 = off), max stake, stop loss, take profit, symbol, app ID.

## How to run
1. Create an API token at Deriv → Account Settings → **API token**, with the **Read** and **Trade** scopes.
2. Open `index.html` in a browser (keep `strategy.js` in the same folder).
3. Paste the token, check the settings, then press **Start**. Press **Stop** any time.

Test on a **demo account** first. Matches/Differs results are random, and no setting guarantees profit.
