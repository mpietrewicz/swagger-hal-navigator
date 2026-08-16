package pl.mpietrewicz.swagger.halnavigator;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.swagger.v3.oas.annotations.Hidden;
import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Hidden
class ConfigurationController {

    private final Properties properties;
    private final ObjectMapper objectMapper = new ObjectMapper();

    ConfigurationController(Properties properties) {
        this.properties = properties;
    }

    @GetMapping(value = "/swagger-hal-navigator/config.js", produces = "application/javascript")
    String configuration() throws JsonProcessingException {
        var config = Map.of(
                "openapiUrl", properties.getOpenapiUrl(),
                "swaggerUiAssetsPath", properties.getSwaggerUiAssetsPath(),
                "debugEnabled", properties.isDebugEnabled());
        return "window.SwaggerHalNavigatorConfig = Object.freeze(" + objectMapper.writeValueAsString(config) + ");";
    }
}
