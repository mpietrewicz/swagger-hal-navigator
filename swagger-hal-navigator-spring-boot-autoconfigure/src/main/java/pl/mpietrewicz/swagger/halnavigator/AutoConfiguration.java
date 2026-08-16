package pl.mpietrewicz.swagger.halnavigator;

import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;

@org.springframework.boot.autoconfigure.AutoConfiguration
@ConditionalOnWebApplication(type = ConditionalOnWebApplication.Type.SERVLET)
@EnableConfigurationProperties(Properties.class)
public class AutoConfiguration {

    @Bean
    ConfigurationController swaggerHalNavigatorConfigurationController(
            Properties properties) {
        return new ConfigurationController(properties);
    }

    @Bean
    IndexController swaggerHalNavigatorIndexController() {
        return new IndexController();
    }

}
