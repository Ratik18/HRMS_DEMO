package com.example.attendance.config;

import java.io.IOException;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;

import javax.crypto.SecretKey;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * Validates the JWT issued by Auth Service (signature, expiry, required claims)
 * and populates the Spring Security context. It never creates tokens.
 */
@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(JwtAuthenticationFilter.class);

    @Value("${security.jwt.secret}")
    private String jwtSecret;

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain)
            throws ServletException, IOException {

        String authHeader = request.getHeader("Authorization");

        // No token: continue; protected endpoints will be rejected with 401 by Spring Security
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        try {
            String token = authHeader.substring(7).trim();
            if (token.isEmpty()) {
                throw new JwtException("Empty JWT token");
            }

            SecretKey secretKey =
                    Keys.hmacShaKeyFor(Base64.getDecoder().decode(jwtSecret.trim()));

            Claims claims = Jwts.parser()
                    .verifyWith(secretKey)
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();

            String email = claims.getSubject();
            if (email == null || email.isBlank()) {
                throw new JwtException("JWT subject missing");
            }

            List<GrantedAuthority> authorities = extractAuthorities(claims);
            if (authorities.isEmpty()) {
                throw new JwtException("JWT roles missing");
            }

            // principal = employeeId from the verified token; falls back to email
            // when the user has no employee mapping (e.g. an ADMIN account)
            Long employeeId = toLong(claims.get("employeeId"));
            Object principal = (employeeId != null) ? employeeId : email;

            UsernamePasswordAuthenticationToken authentication =
                    new UsernamePasswordAuthenticationToken(principal, null, authorities);
            authentication.setDetails(
                    new WebAuthenticationDetailsSource().buildDetails(request));

            SecurityContextHolder.getContext().setAuthentication(authentication);

        } catch (ExpiredJwtException e) {
            reject(response, "JWT token expired. Please login again.");
            return;
        } catch (JwtException | IllegalArgumentException e) {
            log.warn("JWT validation failed: {}", e.getClass().getSimpleName());
            reject(response, "Invalid JWT token");
            return;
        }

        // IMPORTANT: continue the chain after successful authentication
        filterChain.doFilter(request, response);
    }

    private List<GrantedAuthority> extractAuthorities(Claims claims) {
        Object roleClaim = claims.get("roles");
        if (roleClaim == null) {
            roleClaim = claims.get("role");
        }

        List<GrantedAuthority> authorities = new ArrayList<>();
        if (roleClaim instanceof String role) {
            authorities.add(toAuthority(role));
        } else if (roleClaim instanceof List<?> roles) {
            for (Object item : roles) {
                authorities.add(toAuthority(item.toString()));
            }
        }
        return authorities;
    }

    private GrantedAuthority toAuthority(String role) {
        String value = role.trim().toUpperCase();
        return new SimpleGrantedAuthority(value.startsWith("ROLE_") ? value : "ROLE_" + value);
    }

    private Long toLong(Object value) {
        if (value == null) {
            return null;
        }
        if (value instanceof Number number) {
            return number.longValue();
        }
        return Long.parseLong(value.toString());
    }

    private void reject(HttpServletResponse response, String message) throws IOException {
        SecurityContextHolder.clearContext();
        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        response.setContentType("application/json");
        response.getWriter().write("{\"error\":\"" + message + "\"}");
    }
}
