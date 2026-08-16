function loadStyle(url) {
    return new Promise((resolve, reject) => {
        const element = document.createElement('link');
        element.rel = 'stylesheet';
        element.href = url;
        element.onload = resolve;
        element.onerror = () => reject(new Error(`Unable to load stylesheet: ${url}`));
        document.head.append(element);
    });
}

function loadScript(url) {
    return new Promise((resolve, reject) => {
        const element = document.createElement('script');
        element.src = url;
        element.onload = resolve;
        element.onerror = () => reject(new Error(`Unable to load script: ${url}`));
        document.head.append(element);
    });
}

async function start() {
    await loadScript('/swagger-hal-navigator/config.js');
    const config = window.SwaggerHalNavigatorConfig;
    if (!config) throw new Error('Swagger HAL Navigator configuration was not loaded.');

    const assetPath = config.swaggerUiAssetsPath.replace(/\/$/, '');
    await loadStyle(`${assetPath}/swagger-ui.css`);
    await loadScript(`${assetPath}/swagger-ui-bundle.js`);
    await loadScript(`${assetPath}/swagger-ui-standalone-preset.js`);

    const {initializeSwaggerHalNavigator} = await import('./swagger-initializer.js');
    initializeSwaggerHalNavigator(config);
}

start().catch((error) => {
    console.error('[Swagger HAL Navigator] Failed to initialize:', error);
});
