package pl.mpietrewicz.swagger.halnavigator;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import io.swagger.v3.oas.annotations.Hidden;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

class IndexControllerTest {

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(new IndexController()).build();
    }

    @Test
    void isHiddenFromOpenApiDocumentation() {
        assertThat(IndexController.class.isAnnotationPresent(Hidden.class)).isTrue();
    }

    @Test
    void redirectsAddressWithoutTrailingSlashToIndexPage() throws Exception {
        assertRedirectsToIndexPage("/swagger-hal-navigator");
    }

    @Test
    void redirectsAddressWithTrailingSlashToIndexPage() throws Exception {
        assertRedirectsToIndexPage("/swagger-hal-navigator/");
    }

    private void assertRedirectsToIndexPage(String path) throws Exception {
        mockMvc.perform(get(path))
                .andExpect(status().isFound())
                .andExpect(redirectedUrl("/swagger-hal-navigator/index.html"));
    }
}
