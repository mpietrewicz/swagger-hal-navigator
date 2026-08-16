export const VERSION = 'Swagger HAL Navigator 1.0';

const queryDebugEnabled = new URLSearchParams(window.location.search).get('halNavigatorDebug') === 'true';
const propertyDebugEnabled = window.SwaggerHalNavigatorConfig?.debugEnabled === true;
const DEBUG_ENABLED = queryDebugEnabled || propertyDebugEnabled;
const LOGGED_LINK_MATCHES = new Set();

export const LOGGER = Object.freeze({
    log: (...args) => {
        if (DEBUG_ENABLED) console.log(...args);
    },
    warn: (...args) => {
        if (DEBUG_ENABLED) console.warn(...args);
    },
    group: (...args) => {
        if (DEBUG_ENABLED) console.group(...args);
    },
    groupEnd: () => {
        if (DEBUG_ENABLED) console.groupEnd();
    },
    table: (...args) => {
        if (DEBUG_ENABLED) console.table(...args);
    },
});

export function shouldLogLinkMatch(rel, link) {
    if (!DEBUG_ENABLED) return false;
    const href = typeof link?.href === 'string' ? link.href : '<missing href>';
    const logKey = `${rel}\u0000${href}`;
    if (LOGGED_LINK_MATCHES.has(logKey)) return false;
    LOGGED_LINK_MATCHES.add(logKey);
    return true;
}
