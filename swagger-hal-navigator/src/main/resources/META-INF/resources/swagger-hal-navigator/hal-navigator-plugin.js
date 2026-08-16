import {createHalJsonResponseRenderer} from './hal-response-renderer.js';
import {extractHalLinks, isHalJson, parseResponseBody} from './hal-response-parser.js';
import {renderLocationNavigation} from './location-navigation.js';
import {createOperationResolver} from './operation-resolver.js';
import {createSwaggerUiNavigator} from './swagger-ui-navigation.js';

export function SwaggerHalNavigatorPlugin(system) {
    const React = system.React;
    const {findOperationForLink} = createOperationResolver(system);
    const {navigateToOperation} = createSwaggerUiNavigator();
    const navigation = {findOperationForLink, navigateToOperation};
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
