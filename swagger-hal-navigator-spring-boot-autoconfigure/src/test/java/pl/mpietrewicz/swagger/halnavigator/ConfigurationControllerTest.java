package pl.mpietrewicz.swagger.halnavigator;

import static org.assertj.core.api.Assertions.assertThat;

import io.swagger.v3.oas.annotations.Hidden;
import org.junit.jupiter.api.Test;

class ConfigurationControllerTest {

    @Test
    void isHiddenFromOpenApiDocumentation() {
        assertThat(ConfigurationController.class.isAnnotationPresent(Hidden.class)).isTrue();
    }

    @Test
    void exposesConfiguredBrowserSettings() throws Exception {
        var properties = new Properties();
        properties.setOpenapiUrl("/api/openapi");
        properties.setSwaggerUiAssetsPath("/documentation/ui");
        properties.setDebugEnabled(true);

        var javascript = new ConfigurationController(properties).configuration();

        assertThat(javascript).startsWith("window.SwaggerHalNavigatorConfig = Object.freeze(");
        assertThat(javascript).contains("\"openapiUrl\":\"/api/openapi\"");
        assertThat(javascript).contains("\"swaggerUiAssetsPath\":\"/documentation/ui\"");
        assertThat(javascript).contains("\"debugEnabled\":true");
    }
}
