import {LOGGER, VERSION} from './logger.js';

function extractParametersFromHref(href, pathTemplate) {
    const url = new URL(href, window.location.origin);
    const templateSegments = pathTemplate.split('/').filter(Boolean);
    const hrefSegments = url.pathname.split('/').filter(Boolean).slice(-templateSegments.length);
    const parameters = Object.fromEntries(templateSegments.map((segment, index) => {
        const name = segment.match(/^\{([^}]+)}$/)?.[1];
        return name && hrefSegments[index] !== undefined ? [name, decodeURIComponent(hrefSegments[index])] : null;
    }).filter(Boolean));
    url.searchParams.forEach((value, name) => {
        parameters[name] = value;
    });
    return parameters;
}

function findOperationElement(operation) {
    return [...document.querySelectorAll('.opblock')].find((element) => {
        const method = element.querySelector('.opblock-summary-method')?.textContent?.trim().toUpperCase();
        const path = element.querySelector('.opblock-summary-path')?.getAttribute('data-path') ?? element.querySelector('.opblock-summary-path')?.textContent?.trim();
        return method === operation.method && path === operation.pathTemplate;
    });
}

function setInputValue(input, value) {
    const prototype = input instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : input instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(prototype, 'value')?.set?.call(input, String(value));
    input.dispatchEvent(new Event('input', {bubbles: true}));
    input.dispatchEvent(new Event('change', {bubbles: true}));
}

function findParameterControl(operationElement, name) {
    const row = [...operationElement.querySelectorAll('[data-param-name], table.parameters tbody tr')].find((candidate) => candidate.getAttribute('data-param-name') === name || candidate.querySelector('.parameter__name')?.textContent?.trim().startsWith(name));
    return row?.querySelector('select, input, textarea') ?? [...operationElement.querySelectorAll('select, input, textarea')].find((candidate) => candidate.name === name);
}

function fillParameters(operationElement, parameters) {
    Object.entries(parameters).forEach(([name, value]) => {
        const control = findParameterControl(operationElement, name);
        if (control) setInputValue(control, value);
    });
}

export function createSwaggerUiNavigator(system, {timeoutMs = 10000} = {}) {
    let navigationId = 0;

    async function navigateToOperation(operation, href) {
        const id = ++navigationId;
        const parameters = extractParametersFromHref(href, operation.pathTemplate);
        const deadline = Date.now() + timeoutMs;
        const targetUrl = operation.definition?.url;
        const sameUrl = (left, right) => left && right && new URL(left, window.location.href).href === new URL(right, window.location.href).href;

        async function waitFor(probe, description) {
            while (Date.now() < deadline) {
                if (id !== navigationId) throw new Error('Navigation superseded by another link');
                if (system.specSelectors.loadingStatus?.() === 'failed') throw new Error('Unable to load target OpenAPI definition');
                const value = probe();
                if (value) return value;
                await new Promise((resolve) => window.setTimeout(resolve, 40));
            }
            throw new Error(`Timed out waiting for ${description}`);
        }

        try {
            if (targetUrl && !sameUrl(system.specSelectors.url(), targetUrl)) {
                const previousSpec = system.specSelectors.specJson();
                const selector = [...document.querySelectorAll('.topbar select')]
                    .find((select) => [...select.options].some((option) => sameUrl(option.value, targetUrl)));
                if (!selector) throw new Error('Swagger UI definition selector is unavailable');
                // Use the selector's normal change handler to keep Swagger's topbar state in sync.
                setInputValue(selector, [...selector.options].find((option) => sameUrl(option.value, targetUrl)).value);
                await waitFor(() => sameUrl(system.specSelectors.url(), targetUrl)
                    && system.specSelectors.specJson() !== previousSpec
                    && system.specSelectors.loadingStatus?.() !== 'loading', 'target OpenAPI definition');
            }

            function targetElement() {
                if (targetUrl && !sameUrl(system.specSelectors.url(), targetUrl)) throw new Error('Selected OpenAPI definition changed during navigation');
                return findOperationElement(operation);
            }

            const element = await waitFor(targetElement, 'operation');
            const summary = element.querySelector('.opblock-summary-control') ?? element.querySelector('.opblock-summary');
            if (!element.classList.contains('is-open')) summary?.click();
            const tryOut = await waitFor(() => targetElement()?.querySelector('.try-out__btn'), 'Try it out');
            if (tryOut.textContent?.trim().toLowerCase() !== 'cancel') tryOut.click();
            await waitFor(() => {
                const current = targetElement();
                const button = current?.querySelector('.try-out__btn');
                const pathParameters = [...operation.pathTemplate.matchAll(/\{([^}]+)}/g)].map((match) => match[1]);
                return button?.textContent?.trim().toLowerCase() === 'cancel'
                    && pathParameters.every((name) => {
                        const control = findParameterControl(current, name);
                        return control && !control.disabled;
                    });
            }, 'editable parameters');
            const current = targetElement();
            fillParameters(current, parameters);
            current.scrollIntoView({behavior: 'smooth', block: 'start'});
            current.classList.add('hal-navigator-operation-highlight');
            window.setTimeout(() => current.classList.remove('hal-navigator-operation-highlight'), 2000);
        } catch (error) {
            LOGGER.warn(`[${VERSION}] Navigation failed:`, {operation, href, error});
            throw error;
        }
    }

    return {navigateToOperation};
}
