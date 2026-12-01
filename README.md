# Swagger HAL Navigator

Swagger HAL Navigator is a Spring Boot starter that adds a standalone Swagger UI page for HAL APIs. It renders buttons
next to HAL `_links` and `Location` response headers, then opens the matching documented operation with URL parameters
prefilled.

## Quick start

This project is currently used locally as a `1.0.0-SNAPSHOT` dependency. Build and install all of its Maven artifacts
(the parent POM and all modules) into your local Maven repository (`~/.m2/repository`) before adding the starter to
another application:

```text
mvn clean install
```

The target Spring Boot application must already expose a working Swagger UI, including its browser assets, and an
OpenAPI document. This starter does not provide Swagger UI or generate OpenAPI documentation.

Then add the starter to the target application's dependencies:

```xml

<dependency>
    <groupId>pl.mpietrewicz.swagger</groupId>
    <artifactId>swagger-hal-navigator-spring-boot-starter</artifactId>
    <version>1.0.0-SNAPSHOT</version>
</dependency>
```

By default, the application must make Swagger UI assets available at `/swagger-ui` and the OpenAPI document at
`/v3/api-docs`. If it uses other paths, configure them as described below.

After starting the application, open:

```text
http://localhost:<port>/swagger-hal-navigator
```

## How it works

The navigator adds navigation controls to HAL `_links` and `Location` response headers. Selecting one opens the
corresponding Swagger UI operation and fills its parameters from the link URL.

It matches the link URL to an OpenAPI endpoint path, then resolves the operation primarily by matching the HAL relation
to its `operationId`. Identifier formatting differences, such as `apply-promotion` and `applyPromotion`, are handled
automatically. For the most reliable navigation, use the same value for each actionable HAL relation and its OpenAPI
`operationId`.

![Swagger HAL Navigator – demo](docs/images/hal-navigator-demo.gif)

## Configuration

```yaml
swagger:
  hal-navigator:
    openapi-url: /v3/api-docs
    swagger-ui-assets-path: /swagger-ui
    debug-enabled: false
```

- `openapi-url` points to the OpenAPI document used by Swagger UI.
- `swagger-ui-assets-path` is the application path where the existing Swagger UI frontend assets are served.
- `debug-enabled` enables the navigator's browser-console diagnostics. Add `?halNavigatorDebug=true` to the navigator
  page URL for a one-off debugging override.

### Multiple OpenAPI documents

To expose one navigator page with the standard Swagger UI definition selector, configure `urls`. `primary-name` is
optional and selects the initial definition.

```yaml
swagger:
  hal-navigator:
    swagger-ui-assets-path: /swagger-ui
    primary-name: balance-service
    urls:
      - name: person-service
        url: /swagger/person/v3/api-docs
      - name: balance-service
        url: /swagger/balance/v3/api-docs
```

When `urls` is configured, it takes precedence over `openapi-url`. The navigator loads an index of all configured
definitions in the background and caches it for the lifetime of the page. It first matches a link against the currently
selected definition, then searches the others. If exactly one matching operation is found in another definition, clicking
the arrow switches the Swagger UI selector, opens that operation and fills its path and query parameters. This also
applies to `Location` links. Navigation does not execute the request.

While definitions load, unresolved arrows show a loading tooltip. A failed definition does not prevent navigation to
operations found in healthy definitions. Tooltips distinguish loading failures, missing operations and ambiguous matches;
when multiple other definitions match, the navigator does not select one arbitrarily. Reload the page to refresh the index
or retry failed definition loads. JSON and YAML definitions use Swagger UI's resolver and configured request/response
interceptors.

The application must already provide Swagger UI, including its browser assets, and OpenAPI operations should have stable
`operationId` values. For Springdoc, declare them with `@Operation(operationId = "...")`; actionable HAL relations
should use the same value.

### Security

The starter does not modify application security. If static resources or API documentation are protected, allow the
following paths according to the application's security model:

```text
/swagger-hal-navigator
/swagger-hal-navigator/**
/swagger-ui/**
/v3/api-docs/**
```

Only the first two paths are provided by this project; adapt the Swagger UI and OpenAPI paths to the application's
configuration.

## Limitations

- The navigator supports HAL `_links`; it does not support JSON:API `links`, Siren, or HTTP `Link` headers.
- HAL URI templates such as `{?page,size}` are not expanded.
- Link matching requires a corresponding OpenAPI path and works best when `rel` matches `operationId`.
- An external link origin is not followed. Its path is matched against the active document and configured definitions;
  the target operation uses its Swagger UI server settings.
- The form-filling integration relies on Swagger UI DOM selectors and controlled-input behavior. A Swagger UI upgrade
  may require updates to the navigator.

## Troubleshooting

- If the page shows module or stylesheet errors, verify that `/swagger-hal-navigator/**` is publicly served and that the
  browser can load JavaScript modules.
- If an arrow button is disabled, confirm that the HAL link has a valid `href`, its path exists in the configured
  OpenAPI document, and the relation matches an `operationId` or an available fallback rule.
- For cross-definition navigation, include the target definition in `swagger.hal-navigator.urls`. Check the arrow's
  tooltip for loading errors or multiple matching operations.
- If navigation opens an operation without values, verify that the link path and query parameter names match the OpenAPI
  parameter names.
- If HAL links are not displayed or do not match the expected Swagger operations, enable debug logging. The browser
  console then shows link-matching diagnostics, navigation actions, form-filling attempts, and warnings.

## Tests

Run the JavaScript resolver and navigation tests with Node.js 22.7 or later from this project directory:

```text
node --test swagger-hal-navigator/src/test/javascript/*.test.mjs
```

Run the Spring Boot starter tests and install updated browser resources into the local Maven repository with
`mvn install`. Restart applications using the starter and reload the navigator page after an update.

## License

Copyright © 2026 Marek Pietrewicz.

Licensed under the Apache License, Version 2.0. See [LICENSE](LICENSE).
