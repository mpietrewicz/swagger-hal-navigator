import {createHalJsonResponseRenderer} from './hal-response-renderer.js';
import {extractHalLinks, isHalJson, parseResponseBody} from './hal-response-parser.js';
import {renderLocationNavigation} from './location-navigation.js';
import {createOperationResolver} from './operation-resolver.js';
import {createSwaggerUiNavigator} from './swagger-ui-navigation.js';
import {createNavigationButton} from './navigation-button.js';

export function SwaggerHalNavigatorPlugin(system, configuration) {
    const React = system.React;
    const resolver = createOperationResolver(system, configuration);
    const navigator = createSwaggerUiNavigator(system);
    const NavigationButton = createNavigationButton(React, {...resolver, ...navigator});
    const navigation = {NavigationButton};
    const HalJsonResponse = createHalJsonResponseRenderer(React, navigation);

    return {
        wrapComponents: {
            liveResponse: (OriginalLiveResponse) => (props) =>
                React.createElement(React.Fragment, null, React.createElement(OriginalLiveResponse, props), renderLocationNavigation(React, props.response, navigation)),
            responseBody: (OriginalResponseBody) => (props) => {
                const body = parseResponseBody(props.content);
                if (!isHalJson(props.contentType ?? '') || body === null || extractHalLinks(body).length === 0) {
                    return React.createElement(OriginalResponseBody, props);
                }
                return React.createElement(HalJsonResponse, {body});
            },
        },
    };
}
