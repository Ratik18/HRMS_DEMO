package com.hrms.employee.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.web.filter.OncePerRequestFilter;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Runs once for every request, before Spring Security checks access.
 *
 * What it does:
 *  1. Reads the "Authorization: Bearer <token>" header.
 *  2. Validates the token: signature (same secret as the auth-service), expiry,
 *     and the required claims (subject = user email, exp).
 *  3. Reads the "roles" claim (ADMIN, HR, EMPLOYEE) and turns it into the Spring Security
 *     authorities ROLE_ADMIN, ROLE_HR, ROLE_EMPLOYEE.
 *  4. Puts the authenticated user into the Spring Security context.
 *  5. If there is no token, or it is invalid/expired, it does nothing, so the request stays
 *     unauthenticated and SecurityConfig answers 401.
 *
 * The employee-service never issues tokens; the auth-service does.
 * Who may call which endpoint is decided by SecurityConfig and the @PreAuthorize rules
 * on the controllers.
 */
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final String BEARER_PREFIX = "Bearer ";
    private static final String ROLE_PREFIX = "ROLE_";

    // the only roles the HRMS knows about
    private static final Set<String> KNOWN_ROLES = Set.of("ADMIN", "HR", "EMPLOYEE");

    private final JwtDecoder jwtDecoder;

    public JwtAuthenticationFilter(String secret) {
        SecretKey key = new SecretKeySpec(decodeSecret(secret), "HmacSHA256");
        this.jwtDecoder = NimbusJwtDecoder.withSecretKey(key)
                .macAlgorithm(MacAlgorithm.HS256)
                .build();
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {

        String header = request.getHeader(HttpHeaders.AUTHORIZATION);

        if (header != null && header.startsWith(BEARER_PREFIX)) {
            String token = header.substring(BEARER_PREFIX.length()).trim();

            try {
                Jwt jwt = jwtDecoder.decode(token);   // throws if the signature is wrong or the token is expired

                String email = jwt.getSubject();      // the user's email, set by the auth-service
                boolean hasRequiredClaims = email != null && !email.isBlank()
                        && jwt.getExpiresAt() != null;

                if (hasRequiredClaims
                        && SecurityContextHolder.getContext().getAuthentication() == null) {

                    UsernamePasswordAuthenticationToken authentication =
                            new UsernamePasswordAuthenticationToken(email, null, extractAuthorities(jwt));
                    authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));

                    SecurityContextHolder.getContext().setAuthentication(authentication);
                }
            } catch (JwtException | IllegalArgumentException ex) {
                // Bad, tampered or expired token: stay unauthenticated -> 401 later
                SecurityContextHolder.clearContext();
            }
        }

        filterChain.doFilter(request, response);
    }

    // "roles": ["HR"] (or "role": "HR")  ->  ROLE_HR. Unknown values are ignored.
    private Collection<GrantedAuthority> extractAuthorities(Jwt jwt) {
        List<String> roles = jwt.getClaimAsStringList("roles");
        if (roles == null) {
            roles = jwt.getClaimAsStringList("role");
        }
        if (roles == null) {
            return List.of();
        }

        Set<String> normalized = roles.stream()
                .filter(role -> role != null && !role.isBlank())
                .map(role -> role.trim().toUpperCase())
                .map(role -> role.startsWith(ROLE_PREFIX) ? role.substring(ROLE_PREFIX.length()) : role)
                .filter(KNOWN_ROLES::contains)
                .collect(Collectors.toCollection(LinkedHashSet::new));

        return normalized.stream()
                .map(role -> (GrantedAuthority) new SimpleGrantedAuthority(ROLE_PREFIX + role))
                .collect(Collectors.toList());
    }

    /**
     * The secret must be turned into key bytes exactly the way the auth-service does it.
     * The shared secret is a Base64 text, so we Base64-decode it. If the auth-service instead
     * uses the plain text bytes (secret.getBytes()), change the return below to
     * secret.getBytes(StandardCharsets.UTF_8).
     */
    private static byte[] decodeSecret(String secret) {
        try {
            byte[] decoded = Base64.getDecoder().decode(secret);
            if (decoded.length >= 32) {
                return decoded;
            }
        } catch (IllegalArgumentException ignored) {
            // not valid Base64, fall through to plain text
        }
        return secret.getBytes(StandardCharsets.UTF_8);
    }
}
