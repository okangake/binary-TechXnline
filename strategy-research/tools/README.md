# Re-running the strategy research

Needs Node 22+ (it has a built-in WebSocket). It uses Deriv's public data only, so no token is needed.

```bash
cd strategy-research/tools
for s in 1HZ10V 1HZ25V 1HZ50V 1HZ75V 1HZ100V; do node fetch-ticks.mjs $s 14; done   # ~1.2M ticks each, saved in data/
node analyze.cjs                                                                     # prints the results, saves data/results.json
```

- `fetch-ticks.mjs <symbol> <days>` downloads every tick in 2000-second windows (the API returns at most 2000 ticks a request) and reconnects when the server closes the socket.
- `analyze.cjs` backtests the Even/Odd and Over/Under strategies as 1-tick contracts, ranks them on the first half of the data and checks them on the second half.
