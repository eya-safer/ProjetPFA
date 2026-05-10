package com.app.prescription.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Objects;
import java.util.UUID;

@Service
public class FileStorageService {

    private final Path fileStorageLocation;
    private final Path prescriptionStorageLocation;

    public FileStorageService(@Value("${file.upload-dir:uploads/medications}") String uploadDir) {
        this.fileStorageLocation = Paths.get(uploadDir).toAbsolutePath().normalize();
        this.prescriptionStorageLocation = Paths.get("uploads/prescriptions").toAbsolutePath().normalize();

        try {
            Files.createDirectories(this.fileStorageLocation);
            Files.createDirectories(this.prescriptionStorageLocation);
        } catch (Exception ex) {
            throw new RuntimeException("Could not create the upload directories.", ex);
        }
    }

    public String storeFile(MultipartFile file) {
        return saveToLocation(file, fileStorageLocation);
    }

    public String storePrescriptionFile(MultipartFile file) {
        return saveToLocation(file, prescriptionStorageLocation);
    }

    private String saveToLocation(MultipartFile file, Path location) {
        String fileName = StringUtils.cleanPath(Objects.requireNonNull(file.getOriginalFilename()));
        try {
            if (fileName.contains("..")) {
                throw new RuntimeException("Sorry! Filename contains invalid path sequence " + fileName);
            }
            String extension = "";
            int i = fileName.lastIndexOf('.');
            if (i > 0) extension = fileName.substring(i);
            String uniqueFileName = UUID.randomUUID().toString() + extension;
            Path targetLocation = location.resolve(uniqueFileName);
            Files.copy(file.getInputStream(), targetLocation, StandardCopyOption.REPLACE_EXISTING);
            return uniqueFileName;
        } catch (IOException ex) {
            throw new RuntimeException("Could not store file " + fileName + ". Please try again!", ex);
        }
    }

    public void deleteFile(String fileName) {
        deleteFromLocation(fileName, fileStorageLocation);
    }

    public void deletePrescriptionFile(String fileName) {
        deleteFromLocation(fileName, prescriptionStorageLocation);
    }

    private void deleteFromLocation(String fileName, Path location) {
        if (fileName == null || fileName.isEmpty()) return;
        try {
            Path filePath = location.resolve(fileName).normalize();
            Files.deleteIfExists(filePath);
        } catch (IOException ex) {
            System.err.println("Could not delete file " + fileName + " from " + location + ": " + ex.getMessage());
        }
    }
}
