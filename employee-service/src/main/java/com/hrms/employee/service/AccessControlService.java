package com.hrms.employee.service;

import com.hrms.employee.repository.EmployeeRepository;
import com.hrms.employee.repository.OnboardingChecklistRepository;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;

/**
 * Ownership rules, used from @PreAuthorize on the controllers, e.g.
 *   @PreAuthorize("hasAnyRole('ADMIN','HR') or @accessControl.isOwnEmployee(#id, authentication)")
 *
 * A role gives access to a function; these checks make sure an EMPLOYEE only reaches
 * records that belong to them. The employee is identified by the email in the verified
 * JWT (token subject) matched with the employee record's email. The id/email sent by
 * the client is never trusted on its own.
 */
@Service("accessControl")
public class AccessControlService {

    private final EmployeeRepository employeeRepository;
    private final OnboardingChecklistRepository onboardingRepository;

    public AccessControlService(EmployeeRepository employeeRepository,
                                OnboardingChecklistRepository onboardingRepository) {
        this.employeeRepository = employeeRepository;
        this.onboardingRepository = onboardingRepository;
    }

    // Is this employee record the logged-in user's own profile?
    public boolean isOwnEmployee(Long employeeId, Authentication authentication) {
        String email = emailOf(authentication);
        return employeeId != null && email != null
                && employeeRepository.existsByIdAndEmailIgnoreCase(employeeId, email);
    }

    // Is this email the logged-in user's own email?
    public boolean isOwnEmail(String email, Authentication authentication) {
        String ownEmail = emailOf(authentication);
        return email != null && ownEmail != null && email.equalsIgnoreCase(ownEmail);
    }

    // Does this onboarding task belong to the logged-in user?
    public boolean isOwnTask(Long taskId, Authentication authentication) {
        String email = emailOf(authentication);
        return taskId != null && email != null
                && onboardingRepository.existsByIdAndEmployee_EmailIgnoreCase(taskId, email);
    }

    private String emailOf(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            return null;
        }
        String name = authentication.getName();
        return (name == null || name.isBlank()) ? null : name;
    }
}
