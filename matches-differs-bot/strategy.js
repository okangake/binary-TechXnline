/*
 * Matches/Differs cold-digit strategy (pure logic, no network).
 * Works in the browser (window.MDStrategy) and in Node (module.exports).
 */
(function (root) {
    'use strict';

    var DEFAULTS = {
        apiMode: 'new', // 'new' = api.derivws.com (PAT token), 'legacy' = ws.derivws.com v3
        appId: '35e6sAxkFgPau44lcsknF', // your app registered at developers.deriv.com
        accountType: 'demo', // demo | real (new API)
        accountId: '', // optional: force a specific account id (new API)
        symbol: '1HZ75V', // Volatility 75 (1s) Index
        mode: 'DIFFERS', // DIFFERS -> DIGITDIFF, MATCHES -> DIGITMATCH
        minPct: 8.0, // enter when a digit's share of the sample is between minPct…
        threshold: 8.3, // …and this max % (inclusive)
        sampleSize: 1000, // how many recent ticks to analyse
        runsPerSignal: 5, // trades fired per detection
        stopAboveTrigger: true, // end the runs early once the digit rises above stopAbovePct
        stopAbovePct: 8.3, // …this % (editable; at least the entry max %)
        newDigitAfterMax: true, // after runsPerSignal trades on a digit, wait for a different digit
        logClear: 'signal', // auto-clear the log: off | signal (each new signal) | run (each trade)
        duration: 2, // ticks
        stake: 1,
        martingaleMode: 'recover', // off | multiply | recover
        martingale: 2, // stake multiplier after a loss (multiply mode)
        recoveryDuration: 1, // ticks for martingale contracts
        maxRecoverySteps: 1, // martingale trades per losing streak before the loss is accepted
        maxConsecLosses: 3, // stop the bot after this many losses in a row (0 = off)
        recoveryDigit: 'same', // martingale trade digit: same (as the lost trade) | coldest (lowest % now)
        maxStake: 20,
        stopLoss: 20,
        takeProfit: 5,
        currency: 'USD',
    };

    function lastDigit(quote, pipSize) {
        var s = Number(quote).toFixed(pipSize);
        return Number(s.charAt(s.length - 1));
    }

    function digitStats(digits) {
        var counts = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
        for (var i = 0; i < digits.length; i++) counts[digits[i]]++;
        var total = digits.length || 1;
        return counts.map(function (c, d) {
            // rounded so 83/1000 is exactly 8.3 (avoids 8.300000000000001 > 8.3)
            return { digit: d, count: c, pct: Math.round((c / total) * 1e6) / 1e4 };
        });
    }

    function inEntryRange(pct, settings) {
        return pct >= settings.minPct && pct <= settings.threshold;
    }

    /*
     * Scan the sample. inRange: digits whose % is within [minPct, threshold].
     * signal: the in-range digit with the lowest %, ignoring `exclude` (a digit that
     * already had its maximum runs). When 2+ digits qualify the lowest is taken.
     */
    function scan(digits, settings, exclude) {
        var res = { inRange: [], signal: null, excluded: null };
        if (digits.length < settings.sampleSize) return res;
        var stats = digitStats(digits.slice(-settings.sampleSize));
        res.inRange = stats.filter(function (s) {
            return inEntryRange(s.pct, settings);
        }).sort(function (a, b) {
            return a.pct - b.pct || a.digit - b.digit;
        });
        var picks = res.inRange.filter(function (s) {
            if (s.digit === exclude) { res.excluded = s; return false; }
            return true;
        });
        res.signal = picks[0] || null;
        return res;
    }

    /* Digit with the lowest % in the sample right now (no range rules). */
    function coldestDigit(digits, settings) {
        return digitStats(digits.slice(-settings.sampleSize)).slice().sort(function (a, b) {
            return a.pct - b.pct;
        })[0];
    }

    /* True while a martingale recovery is in progress (losses not yet won back). */
    /* Win rate needed to break even at the observed payout (profit per 1 staked). */
    function breakEvenWinRate(settings, mg) {
        var rate = mg.rate || defaultRate(settings.mode);
        return 100 / (1 + rate);
    }

    function inRecovery(settings, mg) {
        var mode = settings.martingaleMode;
        if (mode === 'off' || mg.lastStake == null) return false;
        if (mode === 'recover') return mg.debt > 0;
        return !mg.lastWon;
    }

    function findSignal(digits, settings, exclude) {
        return scan(digits, settings, exclude).signal;
    }

    /* Reason to cancel the remaining runs on `digit`, or null to keep going. */
    function burstCheck(digits, settings, digit) {
        var stats = digitStats(digits.slice(-settings.sampleSize));
        var pct = stats[digit].pct;
        var limit = settings.stopAbovePct != null ? settings.stopAbovePct : settings.threshold;
        if (settings.stopAboveTrigger && pct > limit) {
            return 'Digit ' + digit + ' rose to ' + pct.toFixed(1) + '% (> ' + limit + '%)';
        }
        return null;
    }

    function describeRange(list) {
        return 'Digits ' + list.map(function (s) {
            return s.digit + ' (' + s.pct.toFixed(1) + '%)';
        }).join(', ');
    }

    /* Current % of one digit in the analysed sample. */
    function digitPct(digits, digit, sampleSize) {
        return digitStats(digits.slice(-sampleSize))[digit].pct;
    }

    function contractType(mode) {
        return mode === 'MATCHES' ? 'DIGITMATCH' : 'DIGITDIFF';
    }

    function round2(n) {
        return Math.round(n * 100) / 100;
    }

    /* Default profit per 1 unit staked when no win has been seen yet. */
    function defaultRate(mode) {
        // Deriv's live prices (Dec 2026): Differs pays 1.09, Matches 8.93 per 1.00 staked
        return mode === 'MATCHES' ? 7.93 : 0.09;
    }

    function newMoneyState() {
        return { lastStake: null, lastWon: true, debt: 0, rate: null };
    }

    /* Record a settled trade: unrecovered losses (debt) and the observed payout rate. */
    function recordResult(mg, stake, profit) {
        mg.lastStake = stake;
        mg.lastWon = profit > 0;
        if (profit > 0) {
            mg.rate = profit / stake;
            mg.debt = Math.max(0, round2(mg.debt - profit));
        } else {
            mg.debt = round2(mg.debt - profit);
        }
        return mg;
    }

    /*
     * off      – always the base stake
     * multiply – after a loss, previous stake × martingale; back to base after a win
     * recover  – after losses, the stake whose win pays back every unrecovered loss
     *            plus the normal profit of a base-stake win
     */
    function nextStake(settings, mg) {
        var base = settings.stake;
        var mode = settings.martingaleMode || 'multiply';
        if (mode === 'off' || mg.lastStake == null) return round2(base);
        if (mode === 'multiply') {
            if (mg.lastWon) return round2(base);
            return round2(Math.min(mg.lastStake * settings.martingale, settings.maxStake));
        }
        if (mg.debt <= 0) return round2(base);
        var rate = mg.rate || defaultRate(settings.mode);
        var need = Math.ceil(((mg.debt + base * rate) / rate) * 100) / 100;
        return round2(Math.min(Math.max(need, base), settings.maxStake));
    }

    /*
     * Decide whether another trade may be opened.
     * The stop loss is strict: a trade that could push the loss past it is not placed.
     */
    function riskCheck(settings, totalProfit, stake) {
        if (totalProfit >= settings.takeProfit) return 'Take profit reached';
        if (totalProfit <= -settings.stopLoss) return 'Stop loss reached';
        if (totalProfit - stake < -settings.stopLoss) return 'Stop loss: next stake would exceed the limit';
        return null;
    }

    function buyRequest(settings, digit, stake, duration) {
        var symbolKey = settings.apiMode === 'legacy' ? 'symbol' : 'underlying_symbol';
        var req = {
            buy: 1,
            price: stake,
            parameters: {
                amount: stake,
                basis: 'stake',
                contract_type: contractType(settings.mode),
                currency: settings.currency,
                duration: duration || settings.duration,
                duration_unit: 't',
                barrier: String(digit),
            },
        };
        req.parameters[symbolKey] = settings.symbol;
        return req;
    }

    /* Pick an account from the new API's account list (response shape parsed defensively). */
    function pickAccount(body, settings) {
        var list = (body && (body.data || body.accounts)) || body;
        if (list && !Array.isArray(list) && Array.isArray(list.accounts)) list = list.accounts;
        if (!Array.isArray(list)) return null;
        var norm = list.map(function (a) {
            var id = a.account_id || a.id || a.loginid || a.account;
            var type = String(a.account_type || a.type || a.environment || '').toLowerCase();
            var demo = a.is_virtual === 1 || a.is_virtual === true || a.is_demo === true || type.indexOf('demo') >= 0 ||
                type.indexOf('virtual') >= 0 || /^(VRT|DOT)/i.test(String(id));
            return { id: String(id), demo: demo, currency: a.currency, balance: a.balance, raw: a };
        });
        if (settings.accountId) {
            return norm.filter(function (a) { return a.id === settings.accountId; })[0] || { id: settings.accountId };
        }
        var wantDemo = settings.accountType !== 'real';
        return norm.filter(function (a) { return a.demo === wantDemo; })[0] || null;
    }

    /* Last digit of a settled contract's exit price (new API: exit_spot, legacy: exit_tick). */
    function exitDigit(contract, pipSize) {
        var v = contract.exit_spot != null ? contract.exit_spot : contract.exit_tick_display_value != null ? contract.exit_tick_display_value : contract.exit_tick;
        if (v == null || v === '') return null;
        return lastDigit(v, pipSize);
    }

    var api = {
        DEFAULTS: DEFAULTS,
        lastDigit: lastDigit,
        digitStats: digitStats,
        findSignal: findSignal,
        scan: scan,
        coldestDigit: coldestDigit,
        inRecovery: inRecovery,
        breakEvenWinRate: breakEvenWinRate,
        burstCheck: burstCheck,
        describeRange: describeRange,
        inEntryRange: inEntryRange,
        digitPct: digitPct,
        contractType: contractType,
        nextStake: nextStake,
        newMoneyState: newMoneyState,
        recordResult: recordResult,
        riskCheck: riskCheck,
        buyRequest: buyRequest,
        pickAccount: pickAccount,
        exitDigit: exitDigit,
    };

    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else root.MDStrategy = api;
})(this);
