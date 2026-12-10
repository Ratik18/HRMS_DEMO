package com.example.leave.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.leave.dto.LeaveTypeResponse;
import com.example.leave.model.LeaveType;
import com.example.leave.repository.LeaveTypeRepository;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/leave-types")
public class LeaveTypeController {

    private final LeaveTypeRepository leaveTypeRepository;

    public LeaveTypeController(
            LeaveTypeRepository leaveTypeRepository) {
        this.leaveTypeRepository = leaveTypeRepository;
    }

    // ADMIN, HR and EMPLOYEE can view all leave types
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'HR', 'EMPLOYEE')")
    public ResponseEntity<List<LeaveTypeResponse>> getAllLeaveTypes() {

        List<LeaveTypeResponse> response =
                leaveTypeRepository.findAll()
                        .stream()
                        .map(this::convertToResponse)
                        .toList();

        return ResponseEntity.ok(response);
    }

    // Only ADMIN and HR can create leave types
    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'HR')")
    public ResponseEntity<LeaveTypeResponse> createLeaveType(
            @Valid @RequestBody LeaveType leaveType) {

        LeaveType savedLeaveType =
                leaveTypeRepository.save(leaveType);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(convertToResponse(savedLeaveType));
    }

    // ADMIN, HR and EMPLOYEE can view leave type by ID
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'HR', 'EMPLOYEE')")
    public ResponseEntity<LeaveTypeResponse> getLeaveTypeById(
            @PathVariable Long id) {

        if (id == null || id <= 0) {
            return ResponseEntity.badRequest().build();
        }

        return leaveTypeRepository.findById(id)
                .map(leaveType ->
                        ResponseEntity.ok(
                                convertToResponse(leaveType)))
                .orElseGet(() ->
                        ResponseEntity.notFound().build());
    }

    // Convert entity into response DTO
    private LeaveTypeResponse convertToResponse(
            LeaveType leaveType) {

        return new LeaveTypeResponse(
                leaveType.getId(),
                leaveType.getCode(),
                leaveType.getName(),
                leaveType.getAccrualRatePerMonth(),
                leaveType.getMaxCarryForward(),
                leaveType.getIsPaid());
    }
}