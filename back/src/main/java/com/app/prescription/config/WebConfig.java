package com.app.prescription.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.nio.file.Path;
import java.nio.file.Paths;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    @Value("${file.upload-dir:uploads/medications}")
    private String uploadDir;

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        Path uploadPath = Paths.get(uploadDir);
        String absolutePath = uploadPath.toFile().getAbsolutePath();
        
        // Serve medication images via /uploads/medications/**
        registry.addResourceHandler("/uploads/medications/**")
                .addResourceLocations("file:" + absolutePath + "/");

        // Serve prescription scan images via /uploads/prescriptions/**
        Path prescriptionPath = Paths.get("uploads/prescriptions");
        String prescriptionAbsPath = prescriptionPath.toFile().getAbsolutePath();
        registry.addResourceHandler("/uploads/prescriptions/**")
                .addResourceLocations("file:" + prescriptionAbsPath + "/");
    }
}
