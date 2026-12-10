package com.example.leave.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record LeaveBalanceUpdateRequest(

        @NotNull(message = "Employee ID is required")
        @Min(value = 1, message = "Invalid employee ID")
        Long employeeId,

        @NotNull(message = "Leave type ID is required")
        @Min(value = 1, message = "Invalid leave type ID")
        Long leaveTypeId,

        @NotNull(message = "Year is required")
        @Min(value = 2000, message = "Invalid year")
        @Max(value = 9999, message = "Invalid year")
        Integer year,

        @NotNull(message = "Balance is required")
        @DecimalMin(value = "0.00",
                message = "Balance cannot be negative")
        @Digits(integer = 3, fraction = 2,
                message = "Balance must have maximum 3 integer digits and 2 decimal places")
        BigDecimal balance
) {
}