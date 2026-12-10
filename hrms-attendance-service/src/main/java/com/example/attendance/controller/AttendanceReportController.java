package com.example.attendance.controller;

import java.time.LocalDate;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.attendance.dto.AttendanceResponse;
import com.example.attendance.dto.AttendanceSummaryResponse;
import com.example.attendance.service.AttendanceReportService;
import com.example.attendance.service.AttendanceService;

/**
 * Role rules are enforced in SecurityConfig:
 *  - /summary/me and /monthly/me : any authenticated role (own data only)
 *  - everything else under /reports : HR / ADMIN only
 */
@RestController
@RequestMapping("/api/attendance/reports")
public class AttendanceReportController {

    private final AttendanceService reportService;
    private final AttendanceReportService attendanceService;

    public AttendanceReportController(
            AttendanceService reportService,
            AttendanceReportService attendanceService) {
        this.reportService = reportService;
        this.attendanceService = attendanceService;
    }

    // Own summary (employee id comes from the JWT)
    @GetMapping("/summary/me")
    public ResponseEntity<AttendanceSummaryResponse> mySummary(
            Authentication authentication,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {

        return ResponseEntity.ok(reportService.getAttendanceSummary(
                getEmployeeId(authentication), startDate, endDate));
    }

    // Own monthly report
    @GetMapping("/monthly/me")
    public ResponseEntity<AttendanceSummaryResponse> myMonthly(
            Authentication authentication,
            @RequestParam int year,
            @RequestParam int month) {

        return ResponseEntity.ok(reportService.getMonthlySummary(
                getEmployeeId(authentication), year, month));
    }

    // HR/ADMIN: summary of any employee
    @GetMapping("/summary/{employeeId}")
    public ResponseEntity<AttendanceSummaryResponse> getAttendanceSummary(
            @PathVariable Long employeeId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {

        return ResponseEntity.ok(
                reportService.getAttendanceSummary(employeeId, startDate, endDate));
    }

    // HR/ADMIN: monthly report of any employee
    @GetMapping("/monthly/{employeeId}")
    public ResponseEntity<AttendanceSummaryResponse> getMonthly(
            @PathVariable Long employeeId,
            @RequestParam int year,
            @RequestParam int month) {

        return ResponseEntity.ok(reportService.getMonthlySummary(employeeId, year, month));
    }

    // HR/ADMIN: daily report - everyone's attendance for one date
    @GetMapping("/daily")
    public ResponseEntity<List<AttendanceResponse>> daily(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {

        return ResponseEntity.ok(attendanceService.getAllAttendance(date, date));
    }

    // employeeId comes from the verified JWT (authentication name), never from the client
    private Long getEmployeeId(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new org.springframework.security.authentication
                    .AuthenticationCredentialsNotFoundException("User not authenticated");
        }
        try {
            return Long.valueOf(authentication.getName());
        } catch (NumberFormatException e) {
            throw new org.springframework.security.access
                    .AccessDeniedException("No employee profile is linked to this account");
        }
    }
}
