package com.example.auth.service;

import java.util.Date;
import java.util.List;

import javax.crypto.SecretKey;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.example.auth.model.User;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;

@Service
public class JwtService {

    private final SecretKey secretKey;
    private final long expirationMs;

    public JwtService(
            @Value("${security.jwt.secret}") String secret,
            @Value("${security.jwt.expiration-ms:36000000}") long expirationMs) {

        byte[] keyBytes = Decoders.BASE64.decode(secret);

        this.secretKey = Keys.hmacShaKeyFor(keyBytes);
        this.expirationMs = expirationMs;
    }

    // Generate JWT with user ID, employee ID, email and role
    public String generateToken(User user) {

        if (user == null || user.getId() == null
                || user.getEmail() == null || user.getRole() == null) {
            throw new IllegalArgumentException(
                    "User ID, email and role are required to generate JWT");
        }

        long currentTime = System.currentTimeMillis();

        Date issuedAt = new Date(currentTime);
        Date expiration = new Date(currentTime + expirationMs);

        var builder = Jwts.builder()
                .subject(user.getEmail())
                .claim("userId", user.getId())
                .claim("roles", List.of(user.getRole().name()))
                .issuedAt(issuedAt)
                .expiration(expiration);

        if (user.getEmployeeId() != null) {
            builder.claim("employeeId", user.getEmployeeId());
        }

        return builder
                .signWith(secretKey)
                .compact();
    }

    public long getExpirationSeconds() {
        return expirationMs / 1000;
    }
} 