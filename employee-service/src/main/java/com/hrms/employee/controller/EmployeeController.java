package com.hrms.employee.controller;

import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.hrms.employee.exception.ResourceNotFoundException;
import com.hrms.employee.model.Employee;
import com.hrms.employee.model.EmploymentStatus;
import com.hrms.employee.service.EmployeeService;

/**
 * Employee records.
 *  - ADMIN / HR : full management of all employee records
 *  - EMPLOYEE   : can only read their OWN profile (GET /me, GET /{id}, GET /email/{email})
 */
@RestController
@RequestMapping("/api/employees")
public class EmployeeController {

    private final EmployeeService employeeService;

    public EmployeeController(EmployeeService employeeService) {
        this.employeeService = employeeService;
    }

    // My own profile (any role): found by the email inside the verified JWT
    @GetMapping("/me")
    @PreAuthorize("hasAnyRole('ADMIN','HR','EMPLOYEE')")
    public ResponseEntity<Employee> getMyProfile(Authentication authentication) {

        return employeeService.getEmployeeByEmail(authentication.getName())
                .map(ResponseEntity::ok)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "No employee profile is linked to " + authentication.getName()));
    }

    // Create Employee  (ADMIN, HR)
    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','HR')")
    public ResponseEntity<Employee> createEmployee(
            @RequestBody Employee employee) {

        Employee saved =
                employeeService.createEmployee(employee);

        return new ResponseEntity<>(
                saved, HttpStatus.CREATED);
    }

    // Get All Employees with Pagination  (ADMIN, HR)
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','HR')")
    public ResponseEntity<Page<Employee>> getAllEmployees(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        Page<Employee> employees =
                employeeService.getAllEmployees(page, size);

        return ResponseEntity.ok(employees);
    }

    // Get Employee By ID  (ADMIN, HR, or the employee themself)
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','HR') or @accessControl.isOwnEmployee(#id, authentication)")
    public ResponseEntity<Employee> getEmployeeById(
            @PathVariable Long id) {

        Employee employee =
                employeeService.getEmployeeById(id);

        return ResponseEntity.ok(employee);
    }

    // Get Employee By Email  (ADMIN, HR, or the employee themself)
    @GetMapping("/email/{email}")
    @PreAuthorize("hasAnyRole('ADMIN','HR') or @accessControl.isOwnEmail(#email, authentication)")
    public ResponseEntity<Employee> getEmployeeByEmail(
            @PathVariable String email) {

        Optional<Employee> employee =
                employeeService.getEmployeeByEmail(email);

        return employee.map(ResponseEntity::ok)
                .orElseGet(() ->
                        ResponseEntity.notFound().build());
    }

    // Update Employee  (ADMIN, HR)
    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','HR')")
    public ResponseEntity<Employee> updateEmployee(
            @PathVariable Long id,
            @RequestBody Employee employee) {

        Employee updated =
                employeeService.updateEmployee(id, employee);

        return ResponseEntity.ok(updated);
    }

    // Delete Employee  (ADMIN, HR)
    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','HR')")
    public ResponseEntity<Void> deleteEmployee(
            @PathVariable Long id) {

        employeeService.deleteEmployee(id);

        return ResponseEntity.noContent().build();
    }

    // Get Employees By Department  (ADMIN, HR)
    @GetMapping("/department/{departmentId}")
    @PreAuthorize("hasAnyRole('ADMIN','HR')")
    public ResponseEntity<Page<Employee>> getEmployeesByDepartment(
            @PathVariable Long departmentId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        Page<Employee> employees =
                employeeService.getEmployeesByDepartment(
                        departmentId, page, size);

        return ResponseEntity.ok(employees);
    }

    // Get Employees By Status  (ADMIN, HR)
    @GetMapping("/status/{status}")
    @PreAuthorize("hasAnyRole('ADMIN','HR')")
    public ResponseEntity<Page<Employee>> getEmployeesByStatus(
            @PathVariable EmploymentStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        Page<Employee> employees =
                employeeService.getEmployeesByStatus(
                        status, page, size);

        return ResponseEntity.ok(employees);
    }

    // Get Employees with Pagination  (ADMIN, HR)
    @GetMapping("/pagination")
    @PreAuthorize("hasAnyRole('ADMIN','HR')")
    public ResponseEntity<Page<Employee>> getEmployees(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "5") int size) {

        Page<Employee> employees =
                employeeService.getAllEmployees(page, size);

        return ResponseEntity.ok(employees);
    }
}
