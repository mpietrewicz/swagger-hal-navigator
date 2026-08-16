package pl.mpietrewicz.swagger.halnavigator;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties("swagger.hal-navigator")
public class Properties {

    private String openapiUrl = "/v3/api-docs";
    private String swaggerUiAssetsPath = "/swagger-ui";
    private boolean debugEnabled;

    public String getOpenapiUrl() {
        return openapiUrl;
    }

    public void setOpenapiUrl(String openapiUrl) {
        this.openapiUrl = openapiUrl;
    }

    public String getSwaggerUiAssetsPath() {
        return swaggerUiAssetsPath;
    }

    public void setSwaggerUiAssetsPath(String swaggerUiAssetsPath) {
        this.swaggerUiAssetsPath = swaggerUiAssetsPath;
    }

    public boolean isDebugEnabled() {
        return debugEnabled;
    }

    public void setDebugEnabled(boolean debugEnabled) {
        this.debugEnabled = debugEnabled;
    }

}
