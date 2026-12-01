import assert from 'node:assert/strict';
import {test} from 'node:test';

globalThis.window = {location: {origin: 'http://localhost:8080', href: 'http://localhost:8080/swagger-hal-navigator/', search: ''},
    setTimeout: (callback, delay) => setTimeout(callback, Math.min(delay, 40))};
const {createSwaggerUiNavigator} = await import('../../main/resources/META-INF/resources/swagger-hal-navigator/swagger-ui-navigation.js');

class Input {
    get value() { return this.content; }
    set value(value) { this.content = value; }
    dispatchEvent() {}
}
class Select extends Input {
    get value() { return super.value; }
    set value(value) { super.value = value; }
    dispatchEvent(event) { if (event.type === 'change') this.onChange(); }
}
globalThis.HTMLInputElement = Input;
globalThis.HTMLSelectElement = Select;
globalThis.HTMLTextAreaElement = class extends Input {};
const path = '/contracts/{contractId}/components/{componentId}/premiums/current/availability';
const operation = {method: 'GET', pathTemplate: path, definition: {name: 'balance', url: '/swagger/balance/v3/api-docs'}};
const href = 'http://localhost:8080/api/contracts/contract-1/components/3/premiums/current/availability?month=2027-01';

function setup({crossDefinition = true, fail = false, selectorPresent = true} = {}) {
    let url = crossDefinition ? '/swagger/product/v3/api-docs' : operation.definition.url;
    let spec = {};
    let status = 'success';
    let visible = !crossDefinition;
    let opened = false;
    let tried = false;
    let switches = 0;
    const inputs = Object.fromEntries(['contractId', 'componentId', 'month'].map((name) => [name, new Input()]));
    const rows = Object.entries(inputs).map(([name, input]) => ({getAttribute: () => name, querySelector: () => input}));
    const tryOut = {get textContent() {return tried ? 'Cancel' : 'Try it out';}, click: () => {tried = true;}};
    const block = {
        classList: {contains: () => opened, add() {}, remove() {}}, scrollIntoView() {},
        querySelector(selector) {
            if (selector === '.opblock-summary-method') return {textContent: 'GET'};
            if (selector === '.opblock-summary-path') return {getAttribute: () => path};
            if (selector.includes('summary')) return {click: () => {opened = true;}};
            if (selector === '.try-out__btn') return opened ? tryOut : null;
        },
        querySelectorAll: (selector) => selector.includes('data-param-name') ? (tried ? rows : []) : [],
    };
    const selector = new Select();
    selector.options = [{value: operation.definition.url}];
    selector.onChange = () => {
        switches++;
        url = selector.value;
        status = 'loading';
        setTimeout(() => {status = fail ? 'failed' : 'success'; spec = {}; visible = !fail;}, 60);
    };
    globalThis.document = {querySelectorAll: (query) => query === '.topbar select'
        ? (selectorPresent ? [selector] : []) : visible ? [block] : []};
    const system = {specSelectors: {url: () => url, specJson: () => spec, loadingStatus: () => status}};
    return {system, selector, inputs, getSwitches: () => switches, getOpened: () => opened, getTried: () => tried};
}

test('switches the definition, waits for loading, and fills path and query values', async () => {
    const state = setup();
    await createSwaggerUiNavigator(state.system).navigateToOperation(operation, href);
    assert.equal(state.getSwitches(), 1);
    assert.equal(state.selector.value, operation.definition.url);
    assert.equal(state.getOpened(), true);
    assert.equal(state.getTried(), true);
    assert.equal(state.inputs.contractId.value, 'contract-1');
    assert.equal(state.inputs.componentId.value, '3');
    assert.equal(state.inputs.month.value, '2027-01');
});

test('opens within the current definition without switching it', async () => {
    const state = setup({crossDefinition: false});
    await createSwaggerUiNavigator(state.system).navigateToOperation(operation, href);
    assert.equal(state.getSwitches(), 0);
    assert.equal(state.inputs.componentId.value, '3');
});

test('reports failed target loading instead of filling the source form', async () => {
    const state = setup({fail: true});
    await assert.rejects(createSwaggerUiNavigator(state.system).navigateToOperation(operation, href), /Unable to load target/);
    assert.equal(state.inputs.componentId.value, undefined);
});

test('reports an unavailable selector', async () => {
    const state = setup({selectorPresent: false});
    await assert.rejects(createSwaggerUiNavigator(state.system).navigateToOperation(operation, href), /selector is unavailable/);
});

test('bounds waiting for an operation that never renders', async () => {
    const state = setup({crossDefinition: false});
    globalThis.document = {querySelectorAll: () => []};
    await assert.rejects(createSwaggerUiNavigator(state.system, {timeoutMs: 60}).navigateToOperation(operation, href), /Timed out waiting/);
});
