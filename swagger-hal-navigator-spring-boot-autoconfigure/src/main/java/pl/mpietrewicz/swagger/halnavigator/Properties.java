package pl.mpietrewicz.swagger.halnavigator;

import java.util.ArrayList;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties("swagger.hal-navigator")
public class Properties {

    private String openapiUrl = "/v3/api-docs";
    private List<OpenApiDefinition> urls = new ArrayList<>();
    private String primaryName;
    private String swaggerUiAssetsPath = "/swagger-ui";
    private boolean debugEnabled;

    public String getOpenapiUrl() {
        return openapiUrl;
    }

    public void setOpenapiUrl(String openapiUrl) {
        this.openapiUrl = openapiUrl;
    }

    public List<OpenApiDefinition> getUrls() {
        return urls;
    }

    public void setUrls(List<OpenApiDefinition> urls) {
        this.urls = urls == null ? new ArrayList<>() : new ArrayList<>(urls);
    }

    public String getPrimaryName() {
        return primaryName;
    }

    public void setPrimaryName(String primaryName) {
        this.primaryName = primaryName;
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

    public static class OpenApiDefinition {

        private String name;
        private String url;

        public String getName() {
            return name;
        }

        public void setName(String name) {
            this.name = name;
        }

        public String getUrl() {
            return url;
        }

        public void setUrl(String url) {
            this.url = url;
        }
    }

}
