import {LOGGER} from './logger.js';
import {SwaggerHalNavigatorPlugin} from './hal-navigator-plugin.js';

export function initializeSwaggerHalNavigator(config) {
    window.ui = SwaggerUIBundle({
        url: config.openapiUrl,
        dom_id: '#swagger-ui',
        deepLinking: true,
        displayRequestDuration: true,
        filter: false,
        docExpansion: 'list',
        presets: [SwaggerUIBundle.presets.apis, SwaggerUIStandalonePreset],
        plugins: [SwaggerUIBundle.plugins.DownloadUrl, SwaggerHalNavigatorPlugin],
        layout: 'StandaloneLayout',
    });

    LOGGER.log('[Swagger HAL Navigator] Swagger UI started with the plugin.');
}
