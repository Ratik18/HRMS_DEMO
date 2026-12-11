package com.example.leave.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.leave.config.JwtUserPrincipal;
import com.example.leave.dto.LeaveDecisionRequest;
import com.example.leave.dto.LeaveResponse;
import com.example.leave.service.LeaveApprovalService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/leaves")
public class LeaveApprovalController {

    private final LeaveApprovalService leaveApprovalService;

    public LeaveApprovalController(
            LeaveApprovalService leaveApprovalService) {
        this.leaveApprovalService = leaveApprovalService;
    }

    // Only HR and ADMIN can approve leave requests
    @PutMapping("/{id}/approve")
    @PreAuthorize("hasAnyRole('ADMIN', 'HR')")
    public ResponseEntity<LeaveResponse> approveLeave(
            @PathVariable Long id,
            @Valid @RequestBody LeaveDecisionRequest request,
            Authentication authentication) {

        Long approverId = getAuthenticatedUserId(authentication);

        LeaveResponse response =
                leaveApprovalService.approveLeave(
                        id,
                        approverId,
                        request);

        return ResponseEntity.ok(response);
    }

    // Only HR and ADMIN can reject leave requests
    @PutMapping("/{id}/reject")
    @PreAuthorize("hasAnyRole('ADMIN', 'HR')")
    public ResponseEntity<LeaveResponse> rejectLeave(
            @PathVariable Long id,
            @Valid @RequestBody LeaveDecisionRequest request,
            Authentication authentication) {

        Long approverId = getAuthenticatedUserId(authentication);

        LeaveResponse response =
                leaveApprovalService.rejectLeave(
                        id,
                        approverId,
                        request);

        return ResponseEntity.ok(response);
    }

    // Get authenticated approver's Auth User ID from verified JWT
    private Long getAuthenticatedUserId(
            Authentication authentication) {

        if (authentication == null
                || !authentication.isAuthenticated()) {
            throw new AccessDeniedException(
                    "Authentication is required");
        }

        Object principal = authentication.getPrincipal();

        if (!(principal instanceof JwtUserPrincipal jwtPrincipal)) {
            throw new AccessDeniedException(
                    "Invalid authenticated user");
        }

        Long userId = jwtPrincipal.getUserId();

        if (userId == null || userId <= 0) {
            throw new AccessDeniedException(
                    "Valid approver user ID is missing from JWT");
        }

        return userId;
    }
}