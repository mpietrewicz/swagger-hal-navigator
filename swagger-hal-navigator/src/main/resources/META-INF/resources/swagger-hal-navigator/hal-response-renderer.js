import {LOGGER, VERSION} from './logger.js';

export function createHalJsonResponseRenderer(React, {findOperationForLink, navigateToOperation}) {
    const element = React.createElement;

    function JsonIndent({depth}) {
        return element('span', null, '  '.repeat(depth));
    }

    function JsonPrimitive({value}) {
        if (value === null) return element('span', {className: 'hal-navigator-json-null'}, 'null');
        if (typeof value === 'string') return element('span', {className: 'hal-navigator-json-string'}, JSON.stringify(value));
        if (typeof value === 'number') return element('span', {className: 'hal-navigator-json-number'}, String(value));
        if (typeof value === 'boolean') return element('span', {className: 'hal-navigator-json-boolean'}, String(value));
        return element('span', null, JSON.stringify(value));
    }

    function NavigationButton({rel, href, link}) {
        const operation = findOperationForLink(rel, link);
        const label = operation
            ? `Navigate to ${operation.method} ${operation.pathTemplate}`
            : `No operation found for rel: ${rel}`;

        return element(
            'button',
            {
                type: 'button',
                title: label,
                disabled: !operation,
                className: 'hal-navigator-button hal-navigator-json-navigation-button',
                onClick: (event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    if (!operation) {
                        LOGGER.warn(`[${VERSION}] No operation found for link:`, {rel, href, link});
                        return;
                    }
                    LOGGER.log(`[${VERSION}] Navigating from href:`, {rel, href, operation});
                    navigateToOperation(operation, href);
                },
            },
            '→',
        );
    }

    function renderPropertyName(propertyName) {
        if (propertyName === null) return null;
        return element(
            React.Fragment,
            null,
            element('span', {className: 'hal-navigator-json-key'}, JSON.stringify(propertyName)),
            element('span', {className: 'hal-navigator-json-punctuation'}, ': '),
        );
    }

    function renderValue({value, depth, propertyName, linkContext, jsonPath, trailingComma}) {
        if (value === null || typeof value !== 'object') {
            const isHref = propertyName === 'href' && typeof value === 'string' && linkContext?.rel;
            return element(
                'div',
                {key: jsonPath, className: 'hal-navigator-json-line'},
                element(JsonIndent, {depth}),
                renderPropertyName(propertyName),
                element(JsonPrimitive, {value}),
                isHref ? element(NavigationButton, {rel: linkContext.rel, href: value, link: linkContext.link}) : null,
                trailingComma ? element('span', {className: 'hal-navigator-json-punctuation'}, ',') : null,
            );
        }

        if (Array.isArray(value)) {
            const openingLine = element(
                'div',
                {key: `${jsonPath}-open`},
                element(JsonIndent, {depth}),
                renderPropertyName(propertyName),
                element('span', null, '['),
            );
            const children = value.map((item, index) => {
                const itemLinkContext =
                    linkContext?.rel && item && typeof item === 'object'
                        ? {rel: linkContext.rel, link: item}
                        : linkContext;
                return renderValue({
                    value: item,
                    depth: depth + 1,
                    propertyName: null,
                    linkContext: itemLinkContext,
                    jsonPath: `${jsonPath}[${index}]`,
                    trailingComma: index < value.length - 1,
                });
            });
            const closingLine = element(
                'div',
                {key: `${jsonPath}-close`},
                element(JsonIndent, {depth}),
                element('span', null, trailingComma ? '],' : ']'),
            );
            return element(React.Fragment, {key: jsonPath}, openingLine, ...children, closingLine);
        }

        const entries = Object.entries(value);
        const openingLine = element(
            'div',
            {key: `${jsonPath}-open`},
            element(JsonIndent, {depth}),
            renderPropertyName(propertyName),
            element('span', null, '{'),
        );
        const children = entries.map(([childPropertyName, childValue], index) => {
            let childLinkContext = linkContext;
            if (propertyName === '_links') {
                childLinkContext = {rel: childPropertyName, link: Array.isArray(childValue) ? null : childValue};
            }
            if (childPropertyName === 'href' && linkContext?.rel) {
                childLinkContext = {rel: linkContext.rel, link: linkContext.link ?? value};
            }
            return renderValue({
                value: childValue,
                depth: depth + 1,
                propertyName: childPropertyName,
                linkContext: childLinkContext,
                jsonPath: `${jsonPath}.${childPropertyName}`,
                trailingComma: index < entries.length - 1,
            });
        });
        const closingLine = element(
            'div',
            {key: `${jsonPath}-close`},
            element(JsonIndent, {depth}),
            element('span', null, trailingComma ? '},' : '}'),
        );
        return element(React.Fragment, {key: jsonPath}, openingLine, ...children, closingLine);
    }

    return function HalJsonResponse({body}) {
        return element(
            'div',
            {className: 'hal-navigator-json'},
            renderValue({
                value: body,
                depth: 0,
                propertyName: null,
                linkContext: null,
                jsonPath: '$',
                trailingComma: false
            }),
        );
    };
}
