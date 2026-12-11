package com.example.auth.service;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.example.auth.dto.ForgotPasswordRequest;
import com.example.auth.dto.LoginRequest;
import com.example.auth.dto.LoginResponse;
import com.example.auth.dto.RegisterRequest;
import com.example.auth.enums.Role;
import com.example.auth.exception.InvalidCredentialsException;
import com.example.auth.exception.UserNotFoundException;
import com.example.auth.model.User;
import com.example.auth.repository.UserRepository;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    // REGISTER - not public any more.
    // Only a logged-in HR or ADMIN reaches this method (see SecurityConfig).
    //   HR    -> can create EMPLOYEE accounts only
    //   ADMIN -> can create EMPLOYEE, HR and ADMIN accounts
    public String register(RegisterRequest request, Authentication creator) {

        String email = request.getEmail().trim().toLowerCase();

        if (userRepository.findByEmail(email).isPresent()) {
            throw new IllegalArgumentException(
                    "Email is already registered");
        }

        Role newRole = parseRole(request.getRole());

        if (newRole != Role.EMPLOYEE && !isAdmin(creator)) {
            throw new AccessDeniedException(
                    "Only an ADMIN can create HR or ADMIN accounts");
        }

        String encodedPassword =
                passwordEncoder.encode(request.getPassword());

        User user = new User(email, encodedPassword);
        user.setRole(newRole);

        userRepository.save(user);

        return "Account created for " + email + " with role " + newRole;
    }

    // FORGOT PASSWORD
    public String forgotPassword(ForgotPasswordRequest request) {

        if (!request.getNewPassword().equals(
                request.getConfirmPassword())) {

            throw new IllegalArgumentException(
                    "Passwords do not match");
        }

        String email = request.getEmail().trim().toLowerCase();

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new UserNotFoundException(
                                "No account found with this email"));

        user.setPasswordHash(
                passwordEncoder.encode(request.getNewPassword()));

        userRepository.save(user);

        return "Password updated successfully";
    }

    // LOGIN
    public LoginResponse login(LoginRequest request) {

        String email = request.getEmail().trim().toLowerCase();

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new InvalidCredentialsException(
                                "Invalid email or password"));

        boolean passwordMatches = passwordEncoder.matches(
                request.getPassword(),
                user.getPasswordHash());

        if (!passwordMatches) {
            throw new InvalidCredentialsException(
                    "Invalid email or password");
        }

        // Generate JWT containing user ID, email and role
        String token = jwtService.generateToken(user);

        return new LoginResponse(
                token,
                "Bearer",
                jwtService.getExpirationSeconds());
    }

    // empty role -> EMPLOYEE; anything other than ADMIN / HR / EMPLOYEE -> 400
    private Role parseRole(String role) {

        if (role == null || role.isBlank()) {
            return Role.EMPLOYEE;
        }

        try {
            return Role.valueOf(role.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new IllegalArgumentException(
                    "Role must be ADMIN, HR or EMPLOYEE");
        }
    }

    private boolean isAdmin(Authentication authentication) {

        return authentication != null
                && authentication.getAuthorities().stream()
                        .anyMatch(authority ->
                                "ROLE_ADMIN".equals(authority.getAuthority()));
    }
}
