import {LOGGER, shouldLogLinkMatch, VERSION} from './logger.js';

const HTTP_METHODS = new Set(['get', 'post', 'put', 'patch', 'delete', 'head', 'options']);
const REL_METHOD_PREFIXES = {
    'get-': 'GET',
    'find-': 'GET',
    'create-': 'POST',
    'add-': 'POST',
    'update-': 'PUT',
    'change-': 'PATCH',
    'delete-': 'DELETE',
    'remove-': 'DELETE'
};

function inferHttpMethod(rel, link) {
    if (typeof link?.method === 'string') return link.method.toUpperCase();
    if (rel.toLowerCase() === 'self') return 'GET';
    return Object.entries(REL_METHOD_PREFIXES).find(([prefix]) => rel.toLowerCase().startsWith(prefix))?.[1] ?? null;
}

function getOpenApiOperations(system) {
    const specification = system.specSelectors.specJson()?.toJS();
    if (!specification?.paths) return [];
    return Object.entries(specification.paths).flatMap(([pathTemplate, pathDefinition]) =>
        Object.entries(pathDefinition).filter(([method]) => HTTP_METHODS.has(method.toLowerCase())).map(([method, operation]) => ({
            method: method.toUpperCase(),
            pathTemplate,
            operationId: operation.operationId
        })),
    );
}

function escapeRegularExpression(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function createPathMatcher(pathTemplate) {
    const expression = pathTemplate.split('/').filter(Boolean).map((segment) => /^\{[^}]+}$/.test(segment) ? '[^/]+' : escapeRegularExpression(segment)).join('/');
    return new RegExp(`(?:^|/)${expression}/?$`);
}

function normalizeOperationIdentifier(value) {
    return typeof value === 'string' ? value.toLowerCase().replace(/[^a-z0-9]/g, '') : '';
}

export function createOperationResolver(system) {
    function findOperationForLink(rel, link) {
        const logLinkMatch = shouldLogLinkMatch(rel, link);
        if (typeof link?.href !== 'string') return null;
        let pathname;
        try {
            pathname = new URL(link.href, window.location.origin).pathname;
        } catch (error) {
            if (logLinkMatch) LOGGER.warn(`[${VERSION}] Invalid href:`, {rel, href: link.href, error});
            return null;
        }
        const candidates = getOpenApiOperations(system).filter((operation) => createPathMatcher(operation.pathTemplate).test(pathname));
        if (logLinkMatch) LOGGER.table(candidates);
        const direct = candidates.find((operation) => operation.operationId === rel);
        const normalized = candidates.find((operation) => normalizeOperationIdentifier(operation.operationId) === normalizeOperationIdentifier(rel));
        const method = inferHttpMethod(rel, link);
        const fallback = method ? candidates.filter((operation) => operation.method === method) : [];
        const operation = direct ?? normalized ?? (fallback.length === 1 ? fallback[0] : null);
        if (logLinkMatch) LOGGER.log(`[${VERSION}] Link match:`, {rel, href: link.href, operation});
        return operation;
    }

    return {findOperationForLink};
}
