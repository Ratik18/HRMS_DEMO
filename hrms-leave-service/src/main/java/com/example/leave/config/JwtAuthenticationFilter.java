package com.example.leave.config;

import java.io.IOException;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Date;
import java.util.List;
import java.util.Set;

import javax.crypto.SecretKey;
import javax.sql.DataSource;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final Set<String> ALLOWED_ROLES =
            Set.of("ADMIN", "HR", "EMPLOYEE");

    private final SecretKey signingKey;
    private final String expectedIssuer;
    private final JdbcTemplate jdbcTemplate;

    public JwtAuthenticationFilter(
            @Value("${security.jwt.secret}") String secret,
            @Value("${security.jwt.issuer:}") String expectedIssuer,
            DataSource dataSource) {

        if (secret == null || secret.isBlank()) {
            throw new IllegalArgumentException(
                    "JWT secret must not be empty");
        }

        try {
            this.signingKey =
                    Keys.hmacShaKeyFor(Decoders.BASE64.decode(secret));
        } catch (RuntimeException ex) {
            throw new IllegalArgumentException(
                    "Invalid Base64 JWT secret configuration", ex);
        }

        this.expectedIssuer = expectedIssuer;
        this.jdbcTemplate = new JdbcTemplate(dataSource);
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain)
            throws ServletException, IOException {

        String authorizationHeader =
                request.getHeader(HttpHeaders.AUTHORIZATION);

        if (authorizationHeader == null
                || !authorizationHeader.startsWith("Bearer ")) {

            filterChain.doFilter(request, response);
            return;
        }

        String token = authorizationHeader.substring(7).trim();

        if (token.isEmpty()) {
            SecurityContextHolder.clearContext();
            writeUnauthorizedResponse(response);
            return;
        }

        try {
            var parserBuilder = Jwts.parser()
                    .verifyWith(signingKey);

            if (expectedIssuer != null && !expectedIssuer.isBlank()) {
                parserBuilder.requireIssuer(expectedIssuer);
            }

            Claims claims = parserBuilder
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();

            String email = claims.getSubject();

            if (email == null || email.isBlank()) {
                throw new IllegalArgumentException(
                        "JWT subject/email is missing");
            }

            Date expiration = claims.getExpiration();

            if (expiration == null
                    || !expiration.after(new Date())) {
                throw new IllegalArgumentException(
                        "JWT expiration is missing or expired");
            }

            Long userId = readLongClaim(
                    claims, "userId", true);

            List<SimpleGrantedAuthority> authorities =
                    extractAuthorities(claims);

            if (authorities.isEmpty()) {
                throw new IllegalArgumentException(
                        "JWT roles are missing");
            }

            boolean isEmployee = authorities.stream()
                    .anyMatch(authority ->
                            authority.getAuthority()
                                    .equals("ROLE_EMPLOYEE"));

            Long employeeId = null;

            if (isEmployee) {

                // First check JWT employeeId claim.
                employeeId = readLongClaim(
                        claims, "employeeId", false);

                // If employeeId is absent, resolve it using Auth userId.
                if (employeeId == null) {
                    employeeId = findEmployeeId(userId);
                }

                if (employeeId == null || employeeId <= 0) {
                    throw new IllegalArgumentException(
                            "Employee mapping not found");
                }
            }

            JwtUserPrincipal principal =
                    new JwtUserPrincipal(
                            email,
                            userId,
                            employeeId,
                            authorities);

            UsernamePasswordAuthenticationToken authentication =
                    new UsernamePasswordAuthenticationToken(
                            principal,
                            null,
                            authorities);

            SecurityContextHolder.getContext()
                    .setAuthentication(authentication);

        } catch (JwtException | IllegalArgumentException ex) {

            SecurityContextHolder.clearContext();
            writeUnauthorizedResponse(response);
            return;
        }

        filterChain.doFilter(request, response);
    }

    private Long findEmployeeId(Long userId) {

        try {
            return jdbcTemplate.queryForObject(
                    """
                    SELECT employee_id
                    FROM leave_management.employee_user_mapping
                    WHERE auth_user_id = ?
                    """,
                    Long.class,
                    userId
            );

        } catch (EmptyResultDataAccessException ex) {
            return null;
        }
    }

    private Long readLongClaim(
            Claims claims,
            String claimName,
            boolean required) {

        Object value = claims.get(claimName);

        if (value == null) {
            if (required) {
                throw new IllegalArgumentException(
                        "Required JWT claim is missing: " + claimName);
            }
            return null;
        }

        try {
            Long result = new BigDecimal(value.toString())
                    .longValueExact();

            if (result <= 0) {
                throw new IllegalArgumentException(
                        "JWT claim must be a positive number: "
                                + claimName);
            }

            return result;

        } catch (NumberFormatException
                | ArithmeticException ex) {

            throw new IllegalArgumentException(
                    "Invalid JWT claim: " + claimName, ex);
        }
    }

    private List<SimpleGrantedAuthority> extractAuthorities(
            Claims claims) {

        Object roleClaim = claims.get("roles");

        Collection<?> roles;

        if (roleClaim instanceof Collection<?> collection) {
            roles = collection;
        } else if (roleClaim instanceof String role) {
            roles = List.of(role);
        } else {
            return List.of();
        }

        List<SimpleGrantedAuthority> authorities =
                new ArrayList<>();

        for (Object roleValue : roles) {

            if (roleValue == null) {
                continue;
            }

            String role = roleValue.toString().trim();

            if (role.startsWith("ROLE_")) {
                role = role.substring(5);
            }

            if (!ALLOWED_ROLES.contains(role)) {
                throw new IllegalArgumentException(
                        "Unsupported JWT role");
            }

            authorities.add(
                    new SimpleGrantedAuthority("ROLE_" + role));
        }

        return authorities;
    }

    private void writeUnauthorizedResponse(
            HttpServletResponse response) throws IOException {

        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");

        response.getWriter().write(
                "{\"message\":\"Invalid or expired JWT token\"}");
    }
}