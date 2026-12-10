package com.example.leave.model;

import java.math.BigDecimal;

import com.example.leave.exception.LeaveException;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import jakarta.persistence.Version;

@Entity
@Table(
    name = "leave_balances",
    schema = "leave_management",
    uniqueConstraints = {
        @UniqueConstraint(
            columnNames = {
                "employee_id",
                "leave_type_id",
                "year"
            }
        )
    }
)
public class LeaveBalance {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "employee_id", nullable = false)
    private Long employeeId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "leave_type_id", nullable = false)
    private LeaveType leaveType;

    @Column(name = "year", nullable = false)
    private Integer year;

    @Column(name = "balance", nullable = false, precision = 5, scale = 2)
    private BigDecimal balance;

    @Column(name = "consumed", nullable = false, precision = 5, scale = 2)
    private BigDecimal consumed = BigDecimal.ZERO;

    @Column(name = "reserved", nullable = false, precision = 5, scale = 2)
    private BigDecimal reserved = BigDecimal.ZERO;

    @Version
    @Column(name = "version", nullable = false)
    private Long version;

    public LeaveBalance() {
    }

    public void reserve(BigDecimal days) {

        validateDays(days);

        if (balance == null || consumed == null || reserved == null) {
            throw new LeaveException(
                "Leave balance values cannot be null"
            );
        }

        BigDecimal available = balance
                .subtract(consumed)
                .subtract(reserved);

        if (available.compareTo(days) < 0) {
            throw new LeaveException(
                "Insufficient leave balance"
            );
        }

        reserved = reserved.add(days);
    }

    public void confirmDeduction(BigDecimal days) {

        validateDays(days);

        if (reserved == null || consumed == null
                || reserved.compareTo(days) < 0) {
            throw new LeaveException(
                "Invalid reservation amount"
            );
        }

        reserved = reserved.subtract(days);
        consumed = consumed.add(days);
    }

    public void releaseReservation(BigDecimal days) {

        validateDays(days);

        if (reserved == null || reserved.compareTo(days) < 0) {
            throw new LeaveException(
                "Invalid reservation amount"
            );
        }

        reserved = reserved.subtract(days);
    }

    private void validateDays(BigDecimal days) {

        if (days == null || days.compareTo(BigDecimal.ZERO) <= 0) {
            throw new LeaveException(
                "Leave days must be greater than zero"
            );
        }
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getEmployeeId() {
        return employeeId;
    }

    public void setEmployeeId(Long employeeId) {
        this.employeeId = employeeId;
    }

    public LeaveType getLeaveType() {
        return leaveType;
    }

    public void setLeaveType(LeaveType leaveType) {
        this.leaveType = leaveType;
    }

    public Integer getYear() {
        return year;
    }

    public void setYear(Integer year) {
        this.year = year;
    }

    public BigDecimal getBalance() {
        return balance;
    }

    public void setBalance(BigDecimal balance) {
        this.balance = balance;
    }

    public BigDecimal getConsumed() {
        return consumed;
    }

    public void setConsumed(BigDecimal consumed) {
        this.consumed = consumed;
    }

    public BigDecimal getReserved() {
        return reserved;
    }

    public void setReserved(BigDecimal reserved) {
        this.reserved = reserved;
    }

    public Long getVersion() {
        return version;
    }
}