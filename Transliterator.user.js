// ==UserScript==
// @name         International Character Standardizer (ASCII Transliterator)
// @namespace    http://tampermonkey.net/
// @version      1.1
// @description  Prompts for text, normalizes international characters (e.g., Turkish, Nordic) to ASCII, and copies to clipboard for legacy system compatibility.
// @author       Sanitized Portfolio Version
// @match        https://internal-portal.company.local/*
// @match        *://localhost:8080/*
// @match        *://127.0.0.1:8080/*
// @grant        GM_setClipboard
// ==/UserScript==

/*
 * DISCLAIMER:
 * Sanitized portfolio version of an internal productivity tool.
 * Demonstrates Unicode normalization (NFD) and manual character mapping 
 * to bridge the gap between modern internationalized inputs and legacy 
 * backend systems that strictly require ASCII characters.
 */

(function() {
    'use strict';

const charMap = {
  'ı':'i','İ':'I','ğ':'g','Ğ':'G','ş':'s','Ş':'S',
  'ö':'o','Ö':'O','ç':'c','Ç':'C','ü':'u','Ü':'U',
  'đ':'d','Đ':'D','ł':'l','Ł':'L','ø':'o','Ø':'O',
  'ß':'ss','æ':'ae','Æ':'Ae','å':'a','Å':'A',
  'ӕ':'ae','Ӕ':'Ae'
};

    function transliterate(str) {
    const clean = str
        .normalize('NFC')                             
        .replace(/[^\x00-\x7F]/gu, ch => charMap[ch] ?? ch)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');

    const leftovers = [...clean].filter(ch => ch.codePointAt(0) > 0x7F);
    if (leftovers.length) {
        const report = leftovers.map(ch =>
        `"${ch}" U+${ch.codePointAt(0).toString(16).toUpperCase().padStart(4,'0')}`
        ).join(', ');
        throw new Error(`Untransliterable character(s): ${report}`);
    }
    return clean;
    }

    document.addEventListener('keydown', function(e) {
        // Trigger on Alt + T
        if (e.altKey && e.key.toLowerCase() === 't') {
            e.preventDefault(); 

            const inputString = window.prompt('Enter text to standardize:');

            if (inputString !== null && inputString.trim() !== '') {
                const cleanText = transliterate(inputString.trim());

                // Robust clipboard handling: Async API first, fallback to Tampermonkey grant
                navigator.clipboard.writeText(cleanText).catch(err => {
                    console.warn('Async Clipboard API failed (likely due to internal security policies). Falling back to GM_setClipboard.', err);
                    if (typeof GM_setClipboard !== 'undefined') {
                         GM_setClipboard(cleanText);
                    }
                });
            }
        }
    });
})();
