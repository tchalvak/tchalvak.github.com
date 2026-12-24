const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const script = fs.readFileSync(
    path.join(__dirname, '../js/themeswitcher.js'),
    'utf8'
);

const createPage = (storage, random) => {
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
    const deterministicMath = Object.create(Math);
    deterministicMath.random = random;
    const context = {
        document,
        localStorage: {
            getItem(key) {
                return storage.get(key) || null;
            },
            setItem(key, value) {
                storage.set(key, value);
            },
        },
        Math: deterministicMath,
        navigator: {},
        window: {
            matchMedia() {
                return { matches: false };
            },
        },
    };

    vm.runInNewContext(script, context);
    readyCallbacks.forEach((callback) => callback());

    return { randomizeButton, swatches };
};

test('generates labeled hex swatches and changes them when shuffled', () => {
    const storage = new Map([['site-theme', 'dark']]);
    let randomCalls = 0;
    const { randomizeButton, swatches } = createPage(
        storage,
        () => randomCalls++ < 13 ? 0.1 : 0.8
    );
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
    assert.equal(storage.get('site-color-palette'), shuffledColors.join(','));
});

test('restores the saved palette on page load', () => {
    const storage = new Map([['site-theme', 'dark']]);
    const initialPage = createPage(storage, () => 0.1);
    const initialColors = initialPage.swatches.map((swatch) => swatch.title);

    const reloadedPage = createPage(storage, () => {
        throw new Error('A saved palette should not be randomized on reload');
    });

    assert.deepEqual(
        reloadedPage.swatches.map((swatch) => swatch.title),
        initialColors
    );
});
