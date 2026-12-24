const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

test('generates labeled hex swatches and changes them when shuffled', () => {
    const swatches = Array.from({ length: 5 }, () => ({
        attributes: {},
        listeners: {},
        style: {},
        addEventListener(event, callback) {
            this.listeners[event] = callback;
        },
        setAttribute(name, value) {
            this.attributes[name] = value;
        },
    }));
    const randomizeButton = {
        listeners: {},
        addEventListener(event, callback) {
            this.listeners[event] = callback;
        },
    };
    const readyCallbacks = [];
    const document = {
        addEventListener(event, callback) {
            if (event === 'DOMContentLoaded') readyCallbacks.push(callback);
        },
        body: {
            getAttribute() {
                return 'dark';
            },
            setAttribute() {},
        },
        querySelector(selector) {
            return selector === '.color-palette-label' ? randomizeButton : null;
        },
        querySelectorAll() {
            return swatches;
        },
    };
    let randomCalls = 0;
    const deterministicMath = Object.create(Math);
    deterministicMath.random = () => randomCalls++ < 13 ? 0.1 : 0.8;
    const context = {
        document,
        localStorage: {
            getItem() {
                return 'dark';
            },
            setItem() {},
        },
        Math: deterministicMath,
        navigator: {},
        window: {
            matchMedia() {
                return { matches: false };
            },
        },
    };
    const script = fs.readFileSync(
        path.join(__dirname, '../js/themeswitcher.js'),
        'utf8'
    );

    vm.runInNewContext(script, context);
    readyCallbacks.forEach((callback) => callback());

    const initialColors = swatches.map((swatch) => swatch.title);
    assert.equal(initialColors.length, 5);
    initialColors.forEach((color, index) => {
        assert.match(color, /^#[0-9a-f]{6}$/);
        assert.equal(swatches[index].attributes['aria-label'], `Copy ${color}`);
    });

    randomizeButton.listeners.click();
    const shuffledColors = swatches.map((swatch) => swatch.title);
    assert.notDeepEqual(shuffledColors, initialColors);
    shuffledColors.forEach((color) => assert.match(color, /^#[0-9a-f]{6}$/));
});
