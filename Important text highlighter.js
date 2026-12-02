// ==UserScript==
// @name         Dynamic Risk Flag Highlighter & DOM Walker
// @namespace    http://tampermonkey.net/
// @version      1.1
// @description  Continuously monitors and highlights critical compliance risk flags using a TreeWalker and debounced MutationObservers to prevent UI lag.
// @author       Sanitized Portfolio Version
// @match        https://internal-portal.company.local/*
// @match        *://localhost:8080/*
// @match        *://127.0.0.1:8080/*
// @grant        none
// ==/UserScript==

/*
 * DISCLAIMER:
 * Sanitized portfolio version of an internal compliance tool.
 * Highlights advanced DOM traversal using `document.createTreeWalker` for
 * high-performance text node scanning, combined with debounced MutationObservers
 * to handle heavy asynchronous UI repaints without causing browser lag.
 */

(function() {
    'use strict';

    const keywords = [
        'UNVERIFIED',
        'SUSPICIOUS ACTIVITY',
        'SANCTIONS FLAG',
        'DATA MISMATCH',
        'ENHANCED DUE DILIGENCE',
        'PENDING MANUAL REVIEW',
        'VERIFIED NOT APPROVED',
        'ALIAS DETECTED',
        'PERIODIC REVIEW',
        'COMPLIANCE QUESTIONNAIRE'
    ];

    // Restored the \b word boundaries lost during sanitization, and reset lastIndex
    // before each test so the global regex does not skip matches across text nodes.
    const regex = new RegExp('\\b(' + keywords.join('|') + ')\\b', 'gi');

    const defaultStyle = 'background-color: #ff0000 !important; color: #ffffff !important; font-weight: 900 !important; padding: 2px 6px !important; border-radius: 4px !important; box-shadow: 0 0 8px rgba(255,0,0,0.8) !important; text-transform: uppercase;';

    const customStyles = {
        'PENDING MANUAL REVIEW': 'background-color: #ffcc00 !important; color: #000000 !important; font-weight: 900 !important; padding: 2px 6px !important; border-radius: 4px !important; box-shadow: 0 0 8px rgba(255,204,0,0.8) !important; text-transform: uppercase;',
        'VERIFIED NOT APPROVED': 'background-color: #00e676 !important; color: #000000 !important; font-weight: 900 !important; padding: 2px 6px !important; border-radius: 4px !important; box-shadow: 0 0 8px rgba(0,230,118,0.8) !important; text-transform: uppercase;'
    };

    function scanAndHighlight() {
        const walker = document.createTreeWalker(
            document.body,
            NodeFilter.SHOW_TEXT,
            {
                acceptNode: function(node) {
                    const parent = node.parentNode;
                    if (parent && (parent.nodeName === 'SCRIPT' ||
                        parent.nodeName === 'STYLE' ||
                        parent.nodeName === 'NOSCRIPT' ||
                        parent.classList.contains('alert-highlighter-mark'))) {
                        return NodeFilter.FILTER_REJECT;
                    }
                    regex.lastIndex = 0;
                    if (regex.test(node.nodeValue)) {
                        return NodeFilter.FILTER_ACCEPT;
                    }
                    return NodeFilter.FILTER_SKIP;
                }
            }
        );

        const nodesToReplace = [];
        let currentNode;
        while (currentNode = walker.nextNode()) {
            nodesToReplace.push(currentNode);
        }

        nodesToReplace.forEach(node => {
            const text = node.nodeValue;
            const fragment = document.createDocumentFragment();
            let lastIndex = 0;
            regex.lastIndex = 0;
            let match;

            while ((match = regex.exec(text)) !== null) {
                if (match.index > lastIndex) {
                    fragment.appendChild(document.createTextNode(text.substring(lastIndex, match.index)));
                }
                const mark = document.createElement('mark');
                mark.className = 'alert-highlighter-mark';
                const matchKey = match[0].toUpperCase();
                mark.style.cssText = customStyles[matchKey] || defaultStyle;
                mark.textContent = match[0];
                fragment.appendChild(mark);
                lastIndex = regex.lastIndex;
            }

            if (lastIndex < text.length) {
                fragment.appendChild(document.createTextNode(text.substring(lastIndex)));
            }

            if (node.parentNode) {
                node.parentNode.replaceChild(fragment, node);
            }
        });
    }

    setTimeout(scanAndHighlight, 1500);

    let debounceTimer;
    const observer = new MutationObserver(() => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(scanAndHighlight, 300);
    });

    observer.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true
    });
})();