package pl.mpietrewicz.swagger.halnavigator;

import java.net.URI;
import io.swagger.v3.oas.annotations.Hidden;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Hidden
class IndexController {

    @GetMapping({"/swagger-hal-navigator", "/swagger-hal-navigator/"})
    ResponseEntity<Void> index() {
        return ResponseEntity.status(HttpStatus.FOUND)
                .location(URI.create("/swagger-hal-navigator/index.html"))
                .build();
    }
}
