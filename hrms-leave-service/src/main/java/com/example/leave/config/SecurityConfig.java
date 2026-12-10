package com.example.leave.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableMethodSecurity
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    public SecurityConfig(
            JwtAuthenticationFilter jwtAuthenticationFilter) {

        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http) throws Exception {

        http
            .csrf(csrf -> csrf.disable())

            .sessionManagement(session -> session
                .sessionCreationPolicy(SessionCreationPolicy.STATELESS)
            )

            .authorizeHttpRequests(auth -> auth

                // Public health and application information endpoints
                .requestMatchers(
                    "/actuator/health",
                    "/actuator/info"
                ).permitAll()

                // All remaining endpoints require authentication
                .anyRequest().authenticated()
            )

            .exceptionHandling(exception -> exception

                // Handle unauthenticated requests
                .authenticationEntryPoint(
                    (request, response, authException) -> {

                        response.setStatus(401);
                        response.setContentType("application/json");

                        response.getWriter().write(
                            "{\"error\":\"Unauthorized\","
                            + "\"message\":\"Authentication is required "
                            + "or the JWT is invalid\"}"
                        );
                    }
                )

                // Handle access denied requests
                .accessDeniedHandler(
                    (request, response, accessDeniedException) -> {

                        response.setStatus(403);
                        response.setContentType("application/json");

                        response.getWriter().write(
                            "{\"error\":\"Forbidden\","
                            + "\"message\":\"You do not have permission "
                            + "to access this resource\"}"
                        );
                    }
                )
            )

            .addFilterBefore(
                jwtAuthenticationFilter,
                UsernamePasswordAuthenticationFilter.class
            );

        return http.build();
    }
}