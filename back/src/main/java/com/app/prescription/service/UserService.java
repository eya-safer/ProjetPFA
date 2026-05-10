package com.app.prescription.service;

import com.app.prescription.model.User;
import com.app.prescription.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class UserService {
    private final UserRepository userRepository;
    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");

    public List<User> findAll() {
        return userRepository.findAll();
    }

    public User save(User user) {
        String cleanName = user.getName() != null ? user.getName().trim() : "";
        String cleanEmail = user.getEmail() != null ? user.getEmail().trim().toLowerCase() : "";
        String cleanPassword = user.getPassword() != null ? user.getPassword().trim() : "";

        if (cleanName.length() < 2) {
            throw new IllegalArgumentException("Le nom doit contenir au moins 2 caracteres.");
        }
        if (!EMAIL_PATTERN.matcher(cleanEmail).matches()) {
            throw new IllegalArgumentException("Adresse email invalide.");
        }
        if (cleanPassword.length() < 6) {
            throw new IllegalArgumentException("Le mot de passe doit contenir au moins 6 caracteres.");
        }
        if (userRepository.existsByEmail(cleanEmail)) {
            throw new IllegalStateException("Un compte existe deja avec cet email.");
        }

        user.setName(cleanName);
        user.setEmail(cleanEmail);
        user.setPasswordHash(cleanPassword);
        user.setPassword(null);

        return userRepository.save(user);
    }

    public User login(String email, String password) {
        String cleanEmail = email != null ? email.trim().toLowerCase() : "";
        String cleanPassword = password != null ? password.trim() : "";

        if (!EMAIL_PATTERN.matcher(cleanEmail).matches() || cleanPassword.isBlank()) {
            throw new IllegalArgumentException("Email ou mot de passe invalide.");
        }

        Optional<User> found = userRepository.findByEmail(cleanEmail);

        if (found.isPresent()) {
            User user = found.get();
            String storedHash = user.getPasswordHash();
            if (storedHash != null && storedHash.equals(cleanPassword)) {
                return user;
            }
        }

        return null;
    }
}
