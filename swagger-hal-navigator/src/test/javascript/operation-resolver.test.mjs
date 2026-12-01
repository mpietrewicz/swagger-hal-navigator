import assert from 'node:assert/strict';
import {test} from 'node:test';

globalThis.window = {location: {origin: 'http://localhost:8080', href: 'http://localhost:8080/swagger-hal-navigator/', search: ''}};
const {createOperationResolver} = await import('../../main/resources/META-INF/resources/swagger-hal-navigator/operation-resolver.js');

const path = '/contracts/{contractId}/components/{componentId}/premiums/current/availability';
const rel = 'get-component-premium-availability';
const link = {href: 'http://localhost:8080/api/contracts/contract-1/components/3/premiums/current/availability'};
const product = {name: 'product', url: '/swagger/product/v3/api-docs'};
const balance = {name: 'balance', url: '/swagger/balance/v3/api-docs'};
const person = {name: 'person', url: '/swagger/person/v3/api-docs'};
const spec = (id = rel, method = 'get') => ({paths: {[path]: {[method]: {operationId: id}}}});

function setup({active = {paths: {}}, definitions = [product, balance], load = async () => ({spec: spec()})} = {}) {
    let activeUrl = product.url;
    const calls = [];
    const system = {
        getConfigs: () => ({urls: definitions}),
        specSelectors: {url: () => activeUrl, specJson: () => ({toJS: () => active})},
        fn: {resolve: (request) => { calls.push(request.url); return load(request); }},
    };
    return {resolver: createOperationResolver(system), calls,
        select: (url, document) => {activeUrl = url; active = document;}};
}

test('finds a balance operation from product and caches the configured definitions', async () => {
    const {resolver, calls} = setup();
    assert.equal(resolver.resolveLink(rel, link).status, 'loading');
    await resolver.ready;
    const result = resolver.resolveLink(rel, link);
    assert.equal(result.status, 'found');
    assert.deepEqual(result.operation, {method: 'GET', pathTemplate: path, operationId: rel, definition: balance});
    resolver.resolveLink(rel, link);
    assert.equal(calls.length, 2);
    assert.ok(calls.every((url) => url.startsWith('http://localhost:8080/swagger/')));
});

test('keeps active-spec navigation available while other definitions load', async () => {
    let finish;
    const pending = new Promise((resolve) => {finish = resolve;});
    const {resolver} = setup({active: spec(), load: () => pending});
    assert.equal(resolver.resolveLink(rel, link).operation.definition.name, 'product');
    finish({spec: spec()});
    await resolver.ready;
    assert.equal(resolver.resolveLink(rel, link).operation.definition.name, 'product');
});

test('notifies subscribers when a slow definition completes', async () => {
    let finish;
    const pending = new Promise((resolve) => {finish = resolve;});
    const {resolver} = setup({load: () => pending});
    let updates = 0;
    const unsubscribe = resolver.subscribe(() => updates++);
    assert.equal(resolver.resolveLink(rel, link).status, 'loading');
    finish({spec: spec()});
    await resolver.ready;
    assert.equal(updates, 2);
    assert.equal(resolver.getRevision(), 2);
    assert.equal(resolver.resolveLink(rel, link).status, 'found');
    unsubscribe();
});

test('reports ambiguous matches across other definitions', async () => {
    const {resolver} = setup({definitions: [product, balance, person]});
    await resolver.ready;
    assert.equal(resolver.resolveLink(rel, link).status, 'ambiguous');
});

test('distinguishes loading failures from absence and allows a healthy definition to match', async () => {
    const {resolver} = setup({definitions: [product, balance, person], load: async ({url}) => {
        if (url.includes('/person/')) throw new Error('HTTP 503');
        return {spec: spec()};
    }});
    await resolver.ready;
    assert.equal(resolver.resolveLink(rel, link).status, 'found');
    assert.deepEqual(resolver.resolveLink('self', {href: '/missing'}), {status: 'error', definitions: ['person']});
});

test('reports no operation when all documents loaded successfully without a match', async () => {
    const {resolver} = setup({load: async () => ({spec: {paths: {}}})});
    await resolver.ready;
    assert.equal(resolver.resolveLink(rel, link).status, 'not-found');
});

test('matches normalized operation ids, method fallback and GET Location links', async () => {
    const {resolver} = setup({load: async () => ({spec: spec('getComponentPremiumAvailability')})});
    await resolver.ready;
    assert.equal(resolver.resolveLink(rel, link).status, 'found');
    assert.equal(resolver.resolveLink('self', {...link, method: 'GET'}).status, 'found');
    assert.equal(resolver.resolveLink('self', {...link, method: 'POST'}).status, 'not-found');
});

test('uses the newly selected live definition and preserves single-document mode', async () => {
    const {resolver, select} = setup({definitions: [], active: spec()});
    await resolver.ready;
    assert.equal(resolver.resolveLink(rel, link).status, 'found');
    select(balance.url, {paths: {}});
    assert.equal(resolver.resolveLink(rel, link).status, 'not-found');
});

test('does not fetch an arbitrary link origin', async () => {
    const {resolver, calls} = setup();
    await resolver.ready;
    resolver.resolveLink('self', {href: 'https://other.example/unconfigured'});
    assert.equal(calls.length, 2);
});

test('accepts bootstrap configuration before Swagger finishes initializing its system', async () => {
    const system = {
        getConfigs: () => ({}),
        specSelectors: {url: () => product.url, specJson: () => ({toJS: () => ({paths: {}})})},
    };
    const resolver = createOperationResolver(system, {urls: [product, balance]});
    assert.equal(resolver.resolveLink(rel, link).status, 'loading');
    system.fn = {resolve: async () => ({spec: spec()})};
    await resolver.ready;
    assert.equal(resolver.resolveLink(rel, link).operation.definition.name, 'balance');
});
