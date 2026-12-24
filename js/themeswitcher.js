(function () {
    // Theme changing functionality
    const STORAGE_KEY = 'site-theme';
    const PALETTE_STORAGE_KEY = 'site-color-palette';


    const applyTheme = function (theme) {
        const toggle = document.querySelector('.theme-toggle');
        const resolvedTheme = theme === 'light' ? 'light' : 'dark';
        const body = document.body;
        body.setAttribute('data-theme', resolvedTheme);
        localStorage.setItem(STORAGE_KEY, resolvedTheme);

        if (toggle && toggle.textContent && toggle.setAttribute) {
            toggle.textContent = resolvedTheme === 'dark' ? '☀️' : '🌙';
            toggle.setAttribute('aria-label', resolvedTheme === 'dark'
                ? 'Switch to light mode'
                : 'Switch to dark mode');
            toggle.setAttribute('aria-pressed', String(resolvedTheme === 'light'));
        }
    };


    document.addEventListener('DOMContentLoaded', (event) => {
        // defaultify the theme
        const savedTheme = localStorage.getItem(STORAGE_KEY);
        const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
        applyTheme(savedTheme || (prefersDark ? 'dark' : 'light'));

        // where the toggle is, add it's clickability
        const toggle = document.querySelector('.theme-toggle');
        if (toggle) {
            toggle.addEventListener('click', function () {
                const currentTheme = document.body.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
                // Here is the applied theme
                applyTheme(currentTheme === 'dark' ? 'light' : 'dark');
            });
        }
    });


    // Keep generated colors easy to compare in HSL, but expose standard hex values to users.
    const hslToHex = function (hue, saturation, lightness) {
        const saturationRatio = saturation / 100;
        const lightnessRatio = lightness / 100;
        const chroma = (1 - Math.abs((2 * lightnessRatio) - 1)) * saturationRatio;
        const section = hue / 60;
        const secondary = chroma * (1 - Math.abs((section % 2) - 1));
        let red = 0;
        let green = 0;
        let blue = 0;

        if (section < 1) {
            red = chroma; green = secondary;
        } else if (section < 2) {
            red = secondary; green = chroma;
        } else if (section < 3) {
            green = chroma; blue = secondary;
        } else if (section < 4) {
            green = secondary; blue = chroma;
        } else if (section < 5) {
            red = secondary; blue = chroma;
        } else {
            red = chroma; blue = secondary;
        }

        const match = lightnessRatio - (chroma / 2);
        const toHex = function (channel) {
            return Math.round((channel + match) * 255).toString(16).padStart(2, '0');
        };
        return '#' + toHex(red) + toHex(green) + toHex(blue);
    };

    const applyPalette = function (colors) {
        document.querySelectorAll('.color-swatch').forEach(function (swatch, index) {
            const color = colors[index];
            swatch.style.background = color;
            swatch.title = color;
            swatch.setAttribute('aria-label', 'Copy ' + color);
        });
    };

    // Build a coordinated palette rather than unrelated random colors, then sync its copy labels.
    const randomizePalette = function () {
        const swatches = document.querySelectorAll('.color-swatch');
        const baseHue = Math.floor(Math.random() * 360);
        const spread = 18 + Math.floor(Math.random() * 42);
        const offsetDirection = Math.random() > 0.5 ? 1 : -1;
        const colors = [];

        swatches.forEach(function (swatch, index) {
            const hue = (baseHue + (offsetDirection * spread * (index - 2)) + 360) % 360;
            const saturation = 48 + Math.floor(Math.random() * 28);
            const lightness = 58 + Math.floor(Math.random() * 18);
            colors.push(hslToHex(hue, saturation, lightness));
        });
        applyPalette(colors);
        localStorage.setItem(PALETTE_STORAGE_KEY, colors.join(','));
    };

    document.addEventListener('DOMContentLoaded', function () {
        const swatches = document.querySelectorAll('.color-swatch');
        const savedColors = (localStorage.getItem(PALETTE_STORAGE_KEY) || '').split(',');
        const hasSavedPalette = savedColors.length === swatches.length &&
            savedColors.every(function (color) {
                return /^#[0-9a-f]{6}$/i.test(color);
            });

        if (hasSavedPalette) {
            applyPalette(savedColors);
        } else {
            randomizePalette();
        }

        swatches.forEach(function (swatch) {
            swatch.addEventListener('click', function () {
                const color = swatch.title;
                const feedback = function () {
                    swatch.title = 'Copied!';
                    setTimeout(function () {
                        swatch.title = color;
                    }, 1500);
                };

                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(color).then(feedback).catch(function () {});
                }
            });
        });

        const randomizeButton = document.querySelector('.color-palette-label');
        if (randomizeButton) {
            randomizeButton.addEventListener('click', randomizePalette);
        }
    });



})();