import {LOGGER, VERSION} from './logger.js';

export function extractHalLinks(value) {
    const links = [];

    function collectLinkValues(rel, linkValue, jsonPath) {
        if (Array.isArray(linkValue)) {
            linkValue.forEach((item, index) => collectLinkValues(rel, item, `${jsonPath}[${index}]`));
            return;
        }
        if (!linkValue || typeof linkValue !== 'object') {
            LOGGER.warn(`[${VERSION}] Invalid HAL link value:`, {rel, jsonPath, linkValue});
            return;
        }
        if (typeof linkValue.href !== 'string') {
            LOGGER.warn(`[${VERSION}] HAL link does not contain href:`, {rel, jsonPath, linkValue});
            return;
        }
        links.push({rel, link: linkValue, href: linkValue.href, jsonPath});
    }

    function visit(currentValue, jsonPath) {
        if (currentValue === null || typeof currentValue !== 'object') return;
        if (Array.isArray(currentValue)) {
            currentValue.forEach((item, index) => visit(item, `${jsonPath}[${index}]`));
            return;
        }
        if (currentValue._links && typeof currentValue._links === 'object') {
            Object.entries(currentValue._links).forEach(([rel, linkValue]) => collectLinkValues(rel, linkValue, `${jsonPath}._links.${rel}`));
        }
        Object.entries(currentValue).forEach(([name, property]) => {
            if (name !== '_links') visit(property, `${jsonPath}.${name}`);
        });
    }

    visit(value, '$');
    return links;
}

export function parseResponseBody(content) {
    if (content && typeof content === 'object') return typeof content.toJS === 'function' ? content.toJS() : content;
    if (typeof content !== 'string') return null;
    try {
        return JSON.parse(content);
    } catch (error) {
        LOGGER.warn(`[${VERSION}] Failed to parse response as JSON:`, error);
        return null;
    }
}

export function isHalJson(contentType) {
    const normalizedContentType = contentType.toLowerCase();
    return normalizedContentType.includes('application/hal+json') || normalizedContentType.includes('application/json');
}
