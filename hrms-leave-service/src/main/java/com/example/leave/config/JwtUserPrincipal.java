package com.example.leave.config;


import java.util.Collection;
import java.util.List;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

public class JwtUserPrincipal implements UserDetails {

    private final String email;
    private final Long userId;
    private final Long employeeId;

    private final Collection<? extends GrantedAuthority> authorities;

    public JwtUserPrincipal(
            String email,
            Long userId,
            Long employeeId,
            Collection<? extends GrantedAuthority> authorities) {

        if (email == null || email.isBlank()) {
            throw new IllegalArgumentException(
                    "User email must not be empty");
        }

        if (userId == null || userId <= 0) {
            throw new IllegalArgumentException(
                    "Valid user ID is required");
        }

        if (authorities == null || authorities.isEmpty()) {
            throw new IllegalArgumentException(
                    "User authorities must not be empty");
        }

        boolean isEmployee = authorities.stream()
                .anyMatch(authority ->
                        authority != null
                                && "ROLE_EMPLOYEE".equals(
                                        authority.getAuthority()));

        if (isEmployee
                && (employeeId == null || employeeId <= 0)) {
            throw new IllegalArgumentException(
                    "Valid employee ID is required for EMPLOYEE role");
        }

        this.email = email;
        this.userId = userId;
        this.employeeId = employeeId;
        this.authorities = List.copyOf(authorities);
    }

    public String getEmail() {
        return email;
    }

    public Long getUserId() {
        return userId;
    }

    public Long getEmployeeId() {
        return employeeId;
    }

    @Override
    public String getUsername() {
        return email;
    }

    @Override
    public String getPassword() {
        return null;
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return authorities;
    }

    @Override
    public boolean isAccountNonExpired() {
        return true;
    }

    @Override
    public boolean isAccountNonLocked() {
        return true;
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return true;
    }

    @Override
    public boolean isEnabled() {
        return true;
    }
}