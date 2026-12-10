package com.example.leave.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.leave.config.JwtUserPrincipal;
import com.example.leave.dto.LeaveApplicationRequest;
import com.example.leave.dto.LeaveBalanceUpdateRequest;
import com.example.leave.dto.LeaveResponse;
import com.example.leave.model.LeaveBalance;
import com.example.leave.model.LeaveStatus;
import com.example.leave.service.LeaveService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/leaves")
public class LeaveController {

    private final LeaveService leaveService;

    public LeaveController(LeaveService leaveService) {
        this.leaveService = leaveService;
    }

    @PostMapping
    @PreAuthorize("hasRole('EMPLOYEE')")
    public ResponseEntity<LeaveResponse> applyForLeave(
            @Valid @RequestBody LeaveApplicationRequest request,
            Authentication authentication) {

        Long employeeId = getAuthenticatedEmployeeId(authentication);

        LeaveResponse response =
                leaveService.applyForLeave(employeeId, request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    @GetMapping("/my")
    @PreAuthorize("hasRole('EMPLOYEE')")
    public ResponseEntity<List<LeaveResponse>> getMyLeaves(
            Authentication authentication) {

        Long employeeId = getAuthenticatedEmployeeId(authentication);

        return ResponseEntity.ok(
                leaveService.getMyLeaves(employeeId));
    }

    @GetMapping("/balance")
    @PreAuthorize("hasRole('EMPLOYEE')")
    public ResponseEntity<List<LeaveBalance>> getMyLeaveBalance(
            Authentication authentication) {

        Long employeeId = getAuthenticatedEmployeeId(authentication);

        return ResponseEntity.ok(
                leaveService.getMyLeaveBalance(employeeId));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('EMPLOYEE')")
    public ResponseEntity<LeaveResponse> getMyLeaveById(
            @PathVariable Long id,
            Authentication authentication) {

        Long employeeId = getAuthenticatedEmployeeId(authentication);

        return ResponseEntity.ok(
                leaveService.getMyLeaveById(id, employeeId));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'HR')")
    public ResponseEntity<List<LeaveResponse>> getLeavesByStatus(
            @RequestParam LeaveStatus status) {

        return ResponseEntity.ok(
                leaveService.getLeavesByStatus(status));
    }

    @PutMapping("/{id}/cancel")
    @PreAuthorize("hasRole('EMPLOYEE')")
    public ResponseEntity<LeaveResponse> cancelLeave(
            @PathVariable Long id,
            Authentication authentication) {

        Long employeeId = getAuthenticatedEmployeeId(authentication);

        return ResponseEntity.ok(
                leaveService.cancelLeave(id, employeeId));
    }

    // ADMIN and HR manage employee leave balances
    @PutMapping("/balance")
    @PreAuthorize("hasAnyRole('ADMIN', 'HR')")
    public ResponseEntity<LeaveBalance> manageLeaveBalance(
            @Valid @RequestBody LeaveBalanceUpdateRequest request) {

        return ResponseEntity.ok(
                leaveService.manageLeaveBalance(request));
    }

    private Long getAuthenticatedEmployeeId(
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

        Long employeeId = jwtPrincipal.getEmployeeId();

        if (employeeId == null || employeeId <= 0) {
            throw new AccessDeniedException(
                    "Valid employee ID is missing from JWT");
        }

        return employeeId;
    }
}