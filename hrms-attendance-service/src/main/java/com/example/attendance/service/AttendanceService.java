package com.example.attendance.service;

import java.time.Duration;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.temporal.ChronoUnit;
import java.util.List;

import org.springframework.stereotype.Service;

import com.example.attendance.dto.AttendanceSummaryResponse;
import com.example.attendance.exception.AttendanceException;
import com.example.attendance.model.AttendanceRecord;
import com.example.attendance.model.AttendanceStatus;
import com.example.attendance.repository.AttendanceRepository;

@Service
public class AttendanceService {

    private final AttendanceRepository repository;

    public AttendanceService(AttendanceRepository repository) {
        this.repository = repository;
    }

    // Summary for any date range (status counts + total working time)
    public AttendanceSummaryResponse getAttendanceSummary(
            Long employeeId, LocalDate startDate, LocalDate endDate) {

        if (startDate == null || endDate == null) {
            throw new AttendanceException("Start date and end date are required");
        }
        if (startDate.isAfter(endDate)) {
            throw new AttendanceException("Start date cannot be after end date");
        }
        if (ChronoUnit.DAYS.between(startDate, endDate) > 366) {
            throw new AttendanceException("Date range cannot exceed 366 days");
        }

        List<AttendanceRecord> records = repository
                .findByEmployeeIdAndAttendanceDateBetween(employeeId, startDate, endDate);

        long totalMinutes = records.stream()
                .filter(r -> r.getCheckIn() != null && r.getCheckOut() != null)
                .mapToLong(r -> Duration.between(r.getCheckIn(), r.getCheckOut()).toMinutes())
                .sum();

        return new AttendanceSummaryResponse(
                employeeId,
                count(records, AttendanceStatus.PRESENT),
                count(records, AttendanceStatus.ABSENT),
                count(records, AttendanceStatus.HALF_DAY),
                count(records, AttendanceStatus.ON_LEAVE),
                count(records, AttendanceStatus.HOLIDAY),
                count(records, AttendanceStatus.WEEK_OFF),
                totalMinutes);
    }

    // Monthly report
    public AttendanceSummaryResponse getMonthlySummary(
            Long employeeId, int year, int month) {

        if (month < 1 || month > 12) {
            throw new AttendanceException("Month must be between 1 and 12");
        }
        if (year < 2000 || year > 2100) {
            throw new AttendanceException("Year must be between 2000 and 2100");
        }

        YearMonth yearMonth = YearMonth.of(year, month);
        return getAttendanceSummary(
                employeeId, yearMonth.atDay(1), yearMonth.atEndOfMonth());
    }

    private int count(List<AttendanceRecord> records, AttendanceStatus status) {
        return (int) records.stream().filter(r -> r.getStatus() == status).count();
    }
}
