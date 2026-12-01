package pl.mpietrewicz.swagger.halnavigator;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.AutoConfigurations;
import org.springframework.boot.test.context.runner.ReactiveWebApplicationContextRunner;
import org.springframework.test.web.reactive.server.WebTestClient;

class ReactiveAutoConfigurationTest {

    private final ReactiveWebApplicationContextRunner contextRunner = new ReactiveWebApplicationContextRunner()
            .withConfiguration(AutoConfigurations.of(AutoConfiguration.class));

    @Test
    void registersNavigatorControllersInReactiveApplications() {
        contextRunner.run(context -> {
            assertThat(context).hasSingleBean(ConfigurationController.class);
            assertThat(context).hasSingleBean(IndexController.class);
        });
    }

    @Test
    void exposesNavigatorConfigurationThroughWebFlux() {
        WebTestClient.bindToController(new ConfigurationController(new Properties()))
                .build()
                .get()
                .uri("/swagger-hal-navigator/config.js")
                .exchange()
                .expectStatus().isOk()
                .expectBody(String.class)
                .value(body -> assertThat(body).contains("\"openapiUrl\":\"/v3/api-docs\""));
    }
}
