package com.hrms.employee.controller;

import com.hrms.employee.dto.OnboardingTaskResponse;
import com.hrms.employee.dto.UpdateTaskStatusRequest;
import com.hrms.employee.model.TaskStatus;
import com.hrms.employee.service.OnboardingService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Onboarding.
 *  - ADMIN / HR : create tasks, view all tasks, change task status
 *  - EMPLOYEE   : can only VIEW the tasks of their own employee record
 */
@RestController
@RequestMapping("/api/onboarding")
public class OnboardingController {

    private final OnboardingService onboardingService;

    public OnboardingController(
            OnboardingService onboardingService) {
        this.onboardingService = onboardingService;
    }

    // 1. Create onBoarding task  (ADMIN, HR)
    @PostMapping("/employees/{employeeId}/tasks")
    @PreAuthorize("hasAnyRole('ADMIN','HR')")
    public ResponseEntity<OnboardingTaskResponse> createTask(
            @PathVariable Long employeeId,
            @RequestParam String taskName,
            @RequestParam(required = false) String description) {

        OnboardingTaskResponse response =
                onboardingService.createTask(
                        employeeId, taskName, description);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(response);
    }

    // 2. Get all tasks of an employee  (ADMIN, HR, or that employee)
    @GetMapping("/employees/{employeeId}/tasks")
    @PreAuthorize("hasAnyRole('ADMIN','HR') or @accessControl.isOwnEmployee(#employeeId, authentication)")
    public ResponseEntity<List<OnboardingTaskResponse>>
            getTasksByEmployee(@PathVariable Long employeeId) {

        return ResponseEntity.ok(
                onboardingService.getTasksByEmployee(employeeId));
    }

    // 3. Get tasks by employee and status  (ADMIN, HR, or that employee)
    @GetMapping("/employees/{employeeId}/tasks/status")
    @PreAuthorize("hasAnyRole('ADMIN','HR') or @accessControl.isOwnEmployee(#employeeId, authentication)")
    public ResponseEntity<List<OnboardingTaskResponse>>
            getTasksByEmployeeAndStatus(
                    @PathVariable Long employeeId,
                    @RequestParam TaskStatus status) {

        return ResponseEntity.ok(
                onboardingService.getTasksByEmployeeAndStatus(
                        employeeId, status));
    }

    // 4. Get individual task  (ADMIN, HR, or the employee the task belongs to)
    @GetMapping("/tasks/{taskId}")
    @PreAuthorize("hasAnyRole('ADMIN','HR') or @accessControl.isOwnTask(#taskId, authentication)")
    public ResponseEntity<OnboardingTaskResponse> getTaskById(
            @PathVariable Long taskId) {

        return ResponseEntity.ok(
                onboardingService.getTaskById(taskId));
    }

    // 5. Update task status  (ADMIN, HR only: employees cannot change their tasks)
    @PatchMapping("/tasks/{taskId}/status")
    @PreAuthorize("hasAnyRole('ADMIN','HR')")
    public ResponseEntity<OnboardingTaskResponse> updateTaskStatus(
            @PathVariable Long taskId,
            @Valid @RequestBody UpdateTaskStatusRequest request) {

        return ResponseEntity.ok(
                onboardingService.updateTaskStatus(taskId, request));
    }
}
