// ==UserScript==
// @name         SPA ID Extractor & Cross-Portal Redirector
// @namespace    http://tampermonkey.net/
// @version      2.1
// @description  Monitors SPA navigation, precisely extracts entity IDs ignoring query parameters, and forces a new window in a secondary internal portal.
// @author       Sanitized Portfolio Version
// @match        https://internal-backoffice.company.local/*
// @match        *://localhost:8080/*
// @match        *://127.0.0.1:8080/*
// @grant        window.close
// ==/UserScript==

/*
 * DISCLAIMER:
 * Sanitized portfolio version of an internal productivity tool.
 * Demonstrates monitoring Single Page Application (SPA) routing via MutationObservers
 * and using Regex to precisely extract entity IDs from complex URL structures
 * to seamlessly bridge two separate internal web portals.
 */

(function() {
    'use strict';

    // --- CONFIGURATION ---
    // Demo environment: the secondary portal is a sibling of the backoffice app.
    const newBaseUrl = "../portal/index.html?scripts=none&from=backoffice#/profile/";
    // ---------------------

    let lastProcessedId = "";

    function scanAndExecute() {
        const currentUrl = window.location.href;

        if (currentUrl.includes("/compliance/review/")) {
            const match = currentUrl.match(/review\/([^/?#]+)/);

            if (match && match[1]) {
                const extractedId = match[1];

                if (extractedId !== lastProcessedId) {
                    lastProcessedId = extractedId;
                    const finalUrl = newBaseUrl + extractedId + "/overview";

                    window.open(finalUrl, '_blank', 'width=1200,height=800,noopener,noreferrer');

                    setTimeout(() => {
                        window.close();
                    }, 300);
                }
            }
        }
    }

    scanAndExecute();

    const observer = new MutationObserver(() => {
        scanAndExecute();
    });

    observer.observe(document.body, { childList: true, subtree: true });

})();