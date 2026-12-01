function getResponseProperty(response, propertyName) {
    return typeof response?.get === 'function' ? response.get(propertyName) : response?.[propertyName];
}

function toPlainObject(value) {
    return typeof value?.toJS === 'function' ? value.toJS() : value;
}

function getHeaderIgnoreCase(headers, expectedName) {
    const plainHeaders = toPlainObject(headers);
    if (!plainHeaders || typeof plainHeaders !== 'object') return null;

    const matchingEntry = Object.entries(plainHeaders).find(
        ([headerName]) => headerName.toLowerCase() === expectedName.toLowerCase(),
    );
    if (!matchingEntry) return null;

    const headerValue = matchingEntry[1];
    if (Array.isArray(headerValue)) return headerValue[0] ?? null;
    return typeof headerValue === 'string' ? headerValue : String(headerValue);
}

export function renderLocationNavigation(React, response, {NavigationButton}) {
    const location = getHeaderIgnoreCase(getResponseProperty(response, 'headers'), 'location');
    if (!location) return null;

    const element = React.createElement;
    return element(
        'table',
        {className: 'responses-table live-responses-table'},
        element(
            'tbody',
            null,
            element(
                'tr',
                {className: 'response'},
                element('td', {className: 'response-col_status'}),
                element(
                    'td',
                    {className: 'response-col_description'},
                    element(
                        'div',
                        null,
                        element('h5', null, 'Response location link:'),
                        element(
                            'div',
                            {className: 'hal-location-navigation'},
                            element('span', {className: 'hal-location-navigation-url'}, location),
                            element(NavigationButton, {
                                rel: 'self', href: location, link: {href: location, method: 'GET'},
                                className: 'hal-navigator-button hal-location-navigation-button',
                            }),
                        ),
                    ),
                ),
            ),
        ),
    );
}
