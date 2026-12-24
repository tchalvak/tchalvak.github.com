const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const net = require('node:net');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');

test('serves the site homepage and its local assets', async (t) => {
    const portFinder = net.createServer();
    await new Promise((resolve, reject) => {
        portFinder.once('error', reject);
        portFinder.listen(0, '127.0.0.1', resolve);
    });
    const { port } = portFinder.address();
    await new Promise((resolve, reject) => {
        portFinder.close((error) => error ? reject(error) : resolve());
    });

    const server = spawn(
        path.join(root, 'node_modules/.bin/serve'),
        ['-l', `tcp://127.0.0.1:${port}`, '-L', '-n', root],
        { stdio: 'ignore' }
    );
    t.after(async () => {
        if (server.exitCode === null) {
            server.kill();
            await new Promise((resolve) => server.once('exit', resolve));
        }
    });

    const homepageUrl = `http://127.0.0.1:${port}/`;
    let response;
    let lastError;
    const deadline = Date.now() + 5000;
    while (Date.now() < deadline) {
        if (server.exitCode !== null) {
            throw new Error(`Static server exited with code ${server.exitCode}`);
        }
        try {
            response = await fetch(homepageUrl);
            if (response.ok) break;
            lastError = new Error(`Homepage returned HTTP ${response.status}`);
        } catch (error) {
            lastError = error;
        }
        await new Promise((resolve) => setTimeout(resolve, 50));
    }

    assert.ok(response && response.ok, `Site did not start: ${lastError}`);
    const html = await response.text();
    assert.match(html, /<title>Tangent Parados<\/title>/);

    for (const asset of ['/css/style.css', '/css/palette.css', '/js/themeswitcher.js', '/dist/main.js']) {
        const assetResponse = await fetch(new URL(asset, homepageUrl));
        assert.equal(assetResponse.status, 200, `${asset} should load`);
    }
});
