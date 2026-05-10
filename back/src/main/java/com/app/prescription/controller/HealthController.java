package com.app.prescription.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import javax.sql.DataSource;
import java.sql.Connection;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class HealthController {

    private final DataSource dataSource;

    public HealthController(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    @GetMapping("/health")
    public Map<String, String> health() throws Exception {
        try (Connection connection = dataSource.getConnection()) {
            return Map.of(
                    "status", "ok",
                    "database", connection.isValid(2) ? "ok" : "unreachable");
        }
    }
}
