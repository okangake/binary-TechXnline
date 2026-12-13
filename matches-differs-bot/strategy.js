/*
 * Matches/Differs cold-digit strategy (pure logic, no network).
 * Works in the browser (window.MDStrategy) and in Node (module.exports).
 */
(function (root) {
    'use strict';

    var DEFAULTS = {
        appId: '1089',
        symbol: '1HZ75V', // Volatility 75 (1s) Index
        mode: 'DIFFERS', // DIFFERS -> DIGITDIFF, MATCHES -> DIGITMATCH
        threshold: 8.3, // trigger when a digit appears <= this % of the sample
        sampleSize: 1000, // how many recent ticks to analyse
        runsPerSignal: 5, // trades fired per detection
        duration: 2, // ticks
        stake: 1,
        martingale: 1, // stake multiplier after a loss (1 = off)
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

    function contractType(mode) {
        return mode === 'MATCHES' ? 'DIGITMATCH' : 'DIGITDIFF';
    }

    function round2(n) {
        return Math.round(n * 100) / 100;
    }

    function nextStake(settings, lastStake, lastWon) {
        if (lastStake == null || lastWon) return round2(settings.stake);
        return round2(Math.min(lastStake * settings.martingale, settings.maxStake));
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
        return {
            buy: 1,
            price: stake,
            parameters: {
                amount: stake,
                basis: 'stake',
                contract_type: contractType(settings.mode),
                currency: settings.currency,
                duration: settings.duration,
                duration_unit: 't',
                symbol: settings.symbol,
                barrier: String(digit),
            },
        };
    }

    var api = {
        DEFAULTS: DEFAULTS,
        lastDigit: lastDigit,
        digitStats: digitStats,
        findSignal: findSignal,
        contractType: contractType,
        nextStake: nextStake,
        riskCheck: riskCheck,
        buyRequest: buyRequest,
    };

    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else root.MDStrategy = api;
})(this);
