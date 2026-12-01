import {LOGGER} from './logger.js';
import {SwaggerHalNavigatorPlugin} from './hal-navigator-plugin.js';

export function initializeSwaggerHalNavigator(config) {
    const specificationSource = config.urls?.length > 0
        ? {
            urls: config.urls,
            ...(config.primaryName ? {'urls.primaryName': config.primaryName} : {}),
        }
        : {url: config.openapiUrl};

    window.ui = SwaggerUIBundle({
        ...specificationSource,
        dom_id: '#swagger-ui',
        deepLinking: true,
        displayRequestDuration: true,
        filter: false,
        docExpansion: 'list',
        presets: [SwaggerUIBundle.presets.apis, SwaggerUIStandalonePreset],
        plugins: [SwaggerUIBundle.plugins.DownloadUrl, (system) => SwaggerHalNavigatorPlugin(system, config)],
        layout: 'StandaloneLayout',
    });

    LOGGER.log('[Swagger HAL Navigator] Swagger UI started with the plugin.');
}
