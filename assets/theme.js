/*
 * Light / dark theme. Choice: system (default, follows the device), light or dark.
 * Load in <head> so the page never flashes the wrong theme; any button with the
 * class "theme-toggle" cycles System → Light → Dark and is labelled with the choice.
 */
(function () {
    'use strict';
    var KEY = 'site-theme';
    var media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null;
    var LABEL = { system: '◐ System', light: '☀ Light', dark: '☾ Dark' };
    var NEXT = { system: 'light', light: 'dark', dark: 'system' };

    function choice() {
        var c;
        try { c = localStorage.getItem(KEY); } catch (e) {}
        return LABEL[c] ? c : 'system';
    }
    function apply() {
        var c = choice();
        var mode = c === 'system' ? (media && media.matches ? 'light' : 'dark') : c;
        document.documentElement.setAttribute('data-theme', mode);
        var btns = document.querySelectorAll('.theme-toggle');
        for (var i = 0; i < btns.length; i++) {
            btns[i].textContent = LABEL[c];
            btns[i].title = 'Theme: ' + c + (c === 'system' ? ' (now ' + mode + ')' : '') + ' – click to change';
        }
    }
    function cycle() {
        try { localStorage.setItem(KEY, NEXT[choice()]); } catch (e) {}
        apply();
    }

    apply();
    if (media) {
        if (media.addEventListener) media.addEventListener('change', apply);
        else if (media.addListener) media.addListener(apply);
    }
    document.addEventListener('DOMContentLoaded', function () {
        var btns = document.querySelectorAll('.theme-toggle');
        for (var i = 0; i < btns.length; i++) btns[i].addEventListener('click', cycle);
        apply();
    });
    // another tab changed the theme
    window.addEventListener('storage', function (e) { if (e.key === KEY) apply(); });
})();
