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
        threshold: 8.3, // trigger when a digit appears <= this % of the sample
        sampleSize: 1000, // how many recent ticks to analyse
        runsPerSignal: 5, // trades fired per detection
        stopAboveTrigger: true, // end the runs early once the digit rises above the trigger %
        duration: 2, // ticks
        stake: 1,
        martingaleMode: 'recover', // off | multiply | recover
        martingale: 2, // stake multiplier after a loss (multiply mode)
        maxStake: 50,
        stopLoss: 10,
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
            return { digit: d, count: c, pct: (c / total) * 100 };
        });
    }

    /* Returns the coldest digit at or below the threshold, or null. */
    function findSignal(digits, settings) {
        if (digits.length < settings.sampleSize) return null;
        var stats = digitStats(digits.slice(-settings.sampleSize));
        var cold = stats.filter(function (s) {
            return s.pct <= settings.threshold;
        });
        if (!cold.length) return null;
        cold.sort(function (a, b) {
            return a.pct - b.pct;
        });
        return cold[0];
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
        return mode === 'MATCHES' ? 8.0 : 0.095;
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

    function buyRequest(settings, digit, stake) {
        var symbolKey = settings.apiMode === 'legacy' ? 'symbol' : 'underlying_symbol';
        var req = {
            buy: 1,
            price: stake,
            parameters: {
                amount: stake,
                basis: 'stake',
                contract_type: contractType(settings.mode),
                currency: settings.currency,
                duration: settings.duration,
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
