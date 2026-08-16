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

function fillParameters(operationElement, parameters) {
    Object.entries(parameters).forEach(([name, value]) => {
        const row = [...operationElement.querySelectorAll('[data-param-name], table.parameters tbody tr')].find((candidate) => candidate.getAttribute('data-param-name') === name || candidate.querySelector('.parameter__name')?.textContent?.trim().startsWith(name));
        const control = row?.querySelector('select, input, textarea') ?? [...operationElement.querySelectorAll('select, input, textarea')].find((candidate) => candidate.name === name);
        if (control) setInputValue(control, value);
    });
}

export function createSwaggerUiNavigator() {
    function navigateToOperation(operation, href) {
        const operationElement = findOperationElement(operation);
        if (!operationElement) {
            LOGGER.warn(`[${VERSION}] Operation not found:`, operation);
            return;
        }
        const summary = operationElement.querySelector('.opblock-summary-control') ?? operationElement.querySelector('.opblock-summary');
        if (!operationElement.classList.contains('is-open')) summary?.click();
        window.setTimeout(() => {
            const element = findOperationElement(operation) ?? operationElement;
            const tryOut = element.querySelector('.try-out__btn');
            if (tryOut && tryOut.textContent?.trim().toLowerCase() !== 'cancel') tryOut.click();
            window.setTimeout(() => {
                fillParameters(element, extractParametersFromHref(href, operation.pathTemplate));
                element.scrollIntoView({behavior: 'smooth', block: 'start'});
                element.classList.add('hal-navigator-operation-highlight');
                window.setTimeout(() => element.classList.remove('hal-navigator-operation-highlight'), 2000);
            }, 200);
        }, 200);
    }

    return {navigateToOperation};
}
