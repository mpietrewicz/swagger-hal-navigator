import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createHalJsonResponseRenderer} from '../../main/resources/META-INF/resources/swagger-hal-navigator/hal-response-renderer.js';
import {renderLocationNavigation} from '../../main/resources/META-INF/resources/swagger-hal-navigator/location-navigation.js';

const React = {Fragment: 'fragment', createElement: (type, props, ...children) => ({type, props, children})};
const NavigationButton = () => {};
function buttons(tree) {
    if (!tree || typeof tree !== 'object') return [];
    return [...(tree.type === NavigationButton ? [tree.props] : []), ...(tree.children ?? []).flatMap(buttons)];
}

test('HAL links including embedded collections use the shared cross-definition navigation button', () => {
    const render = createHalJsonResponseRenderer(React, {NavigationButton});
    const tree = render({body: {_links: {availability: {href: '/availability'}},
        _embedded: {items: [{_links: {details: [{href: '/details/1'}, {href: '/details/2'}]}}]}}});
    assert.deepEqual(buttons(tree).map(({rel, href}) => ({rel, href})), [
        {rel: 'availability', href: '/availability'}, {rel: 'details', href: '/details/1'}, {rel: 'details', href: '/details/2'},
    ]);
});

test('Location header navigation uses the same component and explicitly resolves GET', () => {
    const tree = renderLocationNavigation(React, {headers: {Location: ['/api/contracts/created']}}, {NavigationButton});
    assert.deepEqual(buttons(tree), [{rel: 'self', href: '/api/contracts/created',
        link: {href: '/api/contracts/created', method: 'GET'}, className: 'hal-navigator-button hal-location-navigation-button'}]);
    assert.equal(renderLocationNavigation(React, {headers: {}}, {NavigationButton}), null);
});
