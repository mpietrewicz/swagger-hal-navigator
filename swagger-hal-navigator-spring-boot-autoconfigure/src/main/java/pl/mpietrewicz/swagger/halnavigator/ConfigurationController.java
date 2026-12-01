package pl.mpietrewicz.swagger.halnavigator;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.swagger.v3.oas.annotations.Hidden;
import java.util.LinkedHashMap;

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
        var config = new LinkedHashMap<String, Object>();
        config.put("openapiUrl", properties.getOpenapiUrl());
        config.put("swaggerUiAssetsPath", properties.getSwaggerUiAssetsPath());
        config.put("debugEnabled", properties.isDebugEnabled());
        if (!properties.getUrls().isEmpty()) {
            config.put("urls", properties.getUrls());
            config.put("primaryName", properties.getPrimaryName());
        }
        return "window.SwaggerHalNavigatorConfig = Object.freeze(" + objectMapper.writeValueAsString(config) + ");";
    }
}
