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

function getOpenApiOperations(specification, definition) {
    if (!specification?.paths) return [];
    return Object.entries(specification.paths).flatMap(([pathTemplate, pathDefinition]) =>
        Object.entries(pathDefinition).filter(([method]) => HTTP_METHODS.has(method.toLowerCase())).map(([method, operation]) => ({
            method: method.toUpperCase(),
            pathTemplate,
            operationId: operation.operationId,
            definition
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

export function createOperationResolver(system, configuration = system.getConfigs?.() ?? {}) {
    const definitions = configuration.urls ?? [];
    const documents = new Map();
    const listeners = new Set();
    let revision = 0;

    function notify() {
        revision += 1;
        listeners.forEach((listener) => listener());
    }

    function sameUrl(left, right) {
        return left && right && new URL(left, window.location.href ?? window.location.origin).href
            === new URL(right, window.location.href ?? window.location.origin).href;
    }

    definitions.forEach((definition) => documents.set(definition.url, {status: 'loading', definition}));
    // Swagger invokes plugins before its configuration and functions are fully initialized.
    const ready = Promise.resolve().then(() => Promise.allSettled(definitions.map(async (definition) => {
        let timeout;
        try {
            // Swagger's resolver handles both JSON and YAML, including external references.
            const config = system.getConfigs();
            const result = await Promise.race([
                system.fn.resolve({
                    url: new URL(definition.url, window.location.href ?? window.location.origin).href,
                    fetch: system.fn.fetch,
                    requestInterceptor: config.requestInterceptor,
                    responseInterceptor: config.responseInterceptor,
                }),
                new Promise((_, reject) => { timeout = setTimeout(() => reject(new Error('Definition loading timed out')), 10000); }),
            ]);
            if (!result.spec?.paths) throw new Error('Definition has no OpenAPI paths');
            documents.set(definition.url, {status: 'loaded', definition, operations: getOpenApiOperations(result.spec, definition)});
        } catch (error) {
            documents.set(definition.url, {status: 'error', definition, error});
            LOGGER.warn(`[${VERSION}] Unable to load definition:`, {definition, error});
        } finally {
            clearTimeout(timeout);
            notify();
        }
    })));

    function matchOperations(operations, rel, link, pathname) {
        const method = inferHttpMethod(rel, link);
        const candidates = operations.filter((operation) => createPathMatcher(operation.pathTemplate).test(pathname)
            && (!method || operation.method === method));
        const direct = candidates.filter((operation) => operation.operationId === rel);
        const normalized = candidates.filter((operation) => normalizeOperationIdentifier(operation.operationId) === normalizeOperationIdentifier(rel));
        return direct.length ? direct : normalized.length ? normalized : method ? candidates : [];
    }

    function resolveLink(rel, link) {
        const logLinkMatch = shouldLogLinkMatch(rel, link);
        if (typeof link?.href !== 'string') return {status: 'not-found'};
        let pathname;
        try {
            pathname = new URL(link.href, window.location.origin).pathname;
        } catch (error) {
            if (logLinkMatch) LOGGER.warn(`[${VERSION}] Invalid href:`, {rel, href: link.href, error});
            return {status: 'not-found'};
        }
        const activeUrl = system.specSelectors.url?.();
        const activeDefinition = definitions.find((definition) => sameUrl(definition.url, activeUrl));
        const activeSpec = system.specSelectors.specJson()?.toJS();
        const activeMatches = matchOperations(getOpenApiOperations(activeSpec, activeDefinition), rel, link, pathname);
        if (activeMatches.length) {
            return activeMatches.length === 1 ? {status: 'found', operation: activeMatches[0]} : {status: 'ambiguous'};
        }
        const others = [...documents.values()].filter((document) => !sameUrl(document.definition.url, activeUrl));
        // Wait for all other definitions before deciding that a match is unique.
        if (others.some((document) => document.status === 'loading')) return {status: 'loading'};
        const matches = matchOperations(others.flatMap((document) => document.operations ?? []), rel, link, pathname);
        if (logLinkMatch) LOGGER.log(`[${VERSION}] Cross-definition matches:`, {rel, href: link.href, matches});
        if (matches.length > 1) return {status: 'ambiguous'};
        if (matches.length === 1) return {status: 'found', operation: matches[0]};
        const failed = others.filter((document) => document.status === 'error');
        return failed.length ? {status: 'error', definitions: failed.map((document) => document.definition.name)} : {status: 'not-found'};
    }

    return {
        resolveLink,
        findOperationForLink: (rel, link) => resolveLink(rel, link).operation ?? null,
        subscribe: (listener) => { listeners.add(listener); return () => listeners.delete(listener); },
        getRevision: () => revision,
        ready,
    };
}
