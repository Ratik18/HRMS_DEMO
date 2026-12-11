package com.example.leave.dto;
import java.math.BigDecimal;

public record LeaveTypeResponse(
        Long id,
        String code,
        String name,
        BigDecimal accrualRatePerMonth,
        Integer maxCarryForward,
        Boolean isPaid
) {
}