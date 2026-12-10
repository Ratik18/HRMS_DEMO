package com.example.attendance.dto;

public class AttendanceSummaryResponse {

    private Long employeeId;
    private int totalPresent;
    private int totalAbsent;
    private int totalHalfDay;
    private int totalLeave;
    private int totalHolidays;
    private int totalWeekOff;
    private long totalWorkingMinutes;
    private double totalWorkingHours;

    public AttendanceSummaryResponse() {
    }

    public AttendanceSummaryResponse(
            Long employeeId,
            int totalPresent,
            int totalAbsent,
            int totalHalfDay,
            int totalLeave,
            int totalHolidays,
            int totalWeekOff,
            long totalWorkingMinutes) {

        this.employeeId = employeeId;
        this.totalPresent = totalPresent;
        this.totalAbsent = totalAbsent;
        this.totalHalfDay = totalHalfDay;
        this.totalLeave = totalLeave;
        this.totalHolidays = totalHolidays;
        this.totalWeekOff = totalWeekOff;
        this.totalWorkingMinutes = totalWorkingMinutes;
        this.totalWorkingHours = Math.round(totalWorkingMinutes / 60.0 * 100.0) / 100.0;
    }

    public Long getEmployeeId() { return employeeId; }
    public int getTotalPresent() { return totalPresent; }
    public int getTotalAbsent() { return totalAbsent; }
    public int getTotalHalfDay() { return totalHalfDay; }
    public int getTotalLeave() { return totalLeave; }
    public int getTotalHolidays() { return totalHolidays; }
    public int getTotalWeekOff() { return totalWeekOff; }
    public long getTotalWorkingMinutes() { return totalWorkingMinutes; }
    public double getTotalWorkingHours() { return totalWorkingHours; }
}
