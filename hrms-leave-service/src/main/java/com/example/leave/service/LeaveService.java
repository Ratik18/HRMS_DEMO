package com.example.leave.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.Year;
import java.time.temporal.ChronoUnit;
import java.util.List;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.leave.dto.LeaveApplicationRequest;
import com.example.leave.dto.LeaveBalanceUpdateRequest;
import com.example.leave.dto.LeaveResponse;
import com.example.leave.exception.LeaveException;
import com.example.leave.model.LeaveBalance;
import com.example.leave.model.LeaveRequest;
import com.example.leave.model.LeaveStatus;
import com.example.leave.model.LeaveType;
import com.example.leave.repository.LeaveBalanceRepository;
import com.example.leave.repository.LeaveRequestRepository;
import com.example.leave.repository.LeaveTypeRepository;

@Service
@Transactional
public class LeaveService {

    private final LeaveRequestRepository leaveRequestRepository;
    private final LeaveBalanceRepository leaveBalanceRepository;
    private final LeaveTypeRepository leaveTypeRepository;

    public LeaveService(
            LeaveRequestRepository leaveRequestRepository,
            LeaveBalanceRepository leaveBalanceRepository,
            LeaveTypeRepository leaveTypeRepository) {

        this.leaveRequestRepository = leaveRequestRepository;
        this.leaveBalanceRepository = leaveBalanceRepository;
        this.leaveTypeRepository = leaveTypeRepository;
    }

    @PreAuthorize("hasRole('EMPLOYEE')")
    public LeaveResponse applyForLeave(
            Long employeeId,
            LeaveApplicationRequest request) {

        validateEmployeeId(employeeId);

        if (request == null) {
            throw new LeaveException(
                    "Leave application details are required");
        }

        validateLeaveDates(
                request.startDate(),
                request.endDate());

        validateLeaveType(request.leaveTypeId());

        List<LeaveStatus> overlappingStatuses = List.of(
                LeaveStatus.PENDING,
                LeaveStatus.APPROVED);

        boolean overlapping =
                leaveRequestRepository.existsOverlappingRequest(
                        employeeId,
                        request.startDate(),
                        request.endDate(),
                        overlappingStatuses);

        if (overlapping) {
            throw new LeaveException(
                    "You already have a pending or approved leave "
                    + "request for the selected dates");
        }

        BigDecimal totalDays = calculateLeaveDays(
                request.startDate(),
                request.endDate());

        LeaveRequest leaveRequest = new LeaveRequest();

        leaveRequest.setEmployeeId(employeeId);
        leaveRequest.setLeaveTypeId(request.leaveTypeId());
        leaveRequest.setStartDate(request.startDate());
        leaveRequest.setEndDate(request.endDate());
        leaveRequest.setTotalDays(totalDays);
        leaveRequest.setReason(request.reason());
        leaveRequest.setStatus(LeaveStatus.PENDING);

        LeaveRequest savedRequest =
                leaveRequestRepository.save(leaveRequest);

        return convertToResponse(savedRequest);
    }

    @PreAuthorize("hasRole('EMPLOYEE')")
    @Transactional(readOnly = true)
    public List<LeaveResponse> getMyLeaves(Long employeeId) {

        validateEmployeeId(employeeId);

        return leaveRequestRepository
                .findByEmployeeIdOrderByCreatedAtDesc(employeeId)
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    @PreAuthorize("hasRole('EMPLOYEE')")
    @Transactional(readOnly = true)
    public List<LeaveBalance> getMyLeaveBalance(Long employeeId) {

        validateEmployeeId(employeeId);

        int currentYear = Year.now().getValue();

        return leaveBalanceRepository
                .findAllByEmployeeIdAndYear(employeeId, currentYear);
    }

    @PreAuthorize("hasRole('EMPLOYEE')")
    @Transactional(readOnly = true)
    public LeaveResponse getMyLeaveById(
            Long leaveId,
            Long employeeId) {

        validateEmployeeId(employeeId);
        validateLeaveId(leaveId);

        LeaveRequest leaveRequest = leaveRequestRepository
                .findByIdAndEmployeeId(leaveId, employeeId)
                .orElseThrow(() -> new LeaveException(
                        "Leave request not found"));

        return convertToResponse(leaveRequest);
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'HR')")
    @Transactional(readOnly = true)
    public List<LeaveResponse> getLeavesByStatus(LeaveStatus status) {

        if (status == null) {
            throw new LeaveException("Leave status is required");
        }

        return leaveRequestRepository
                .findByStatusOrderByCreatedAtAsc(status)
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    // ADMIN and HR can create or update leave balances
    @PreAuthorize("hasAnyRole('ADMIN', 'HR')")
    public LeaveBalance manageLeaveBalance(
            com.example.leave.dto.LeaveBalanceUpdateRequest request) {

        if (request == null) {
            throw new LeaveException(
                    "Leave balance details are required");
        }

        validateEmployeeId(request.employeeId());

        if (request.leaveTypeId() == null
                || request.leaveTypeId() <= 0) {
            throw new LeaveException("Invalid leave type ID");
        }

        if (request.year() == null
                || request.year() < 2000
                || request.year() > 9999) {
            throw new LeaveException("Invalid leave year");
        }

        BigDecimal newBalance = request.balance();

        if (newBalance == null
                || newBalance.compareTo(BigDecimal.ZERO) < 0
                || newBalance.scale() > 2
                || newBalance.precision() > 5) {
            throw new LeaveException("Invalid leave balance amount");
        }

        LeaveType leaveType = leaveTypeRepository
                .findById(request.leaveTypeId())
                .orElseThrow(() -> new LeaveException(
                        "Leave type not found"));

        LeaveBalance balance = leaveBalanceRepository
                .findByEmployeeIdAndLeaveType_IdAndYear(
                        request.employeeId(),
                        request.leaveTypeId(),
                        request.year())
                .orElse(null);

        if (balance == null) {

            LeaveBalance newLeaveBalance = new LeaveBalance();

            newLeaveBalance.setEmployeeId(request.employeeId());
            newLeaveBalance.setLeaveType(leaveType);
            newLeaveBalance.setYear(request.year());
            newLeaveBalance.setBalance(newBalance);
            newLeaveBalance.setConsumed(BigDecimal.ZERO);
            newLeaveBalance.setReserved(BigDecimal.ZERO);

            return leaveBalanceRepository.save(newLeaveBalance);
        }

        BigDecimal alreadyUsed = balance.getConsumed()
                .add(balance.getReserved());

        if (newBalance.compareTo(alreadyUsed) < 0) {
            throw new LeaveException(
                    "New balance cannot be less than consumed "
                    + "and reserved leave days");
        }

        balance.setBalance(newBalance);

        return leaveBalanceRepository.save(balance);
    }

    @PreAuthorize("hasRole('EMPLOYEE')")
    public LeaveResponse cancelLeave(
            Long leaveId,
            Long employeeId) {

        validateEmployeeId(employeeId);
        validateLeaveId(leaveId);

        LeaveRequest leaveRequest = leaveRequestRepository
                .findByIdForUpdate(leaveId)
                .orElseThrow(() -> new LeaveException(
                        "Leave request not found"));

        if (!employeeId.equals(leaveRequest.getEmployeeId())) {
            throw new LeaveException(
                    "You are not allowed to cancel this leave request");
        }

        if (leaveRequest.getStatus() != LeaveStatus.PENDING) {
            throw new LeaveException(
                    "Only pending leave requests can be cancelled");
        }

        leaveRequest.setStatus(LeaveStatus.CANCELLED);

        LeaveRequest updatedRequest =
                leaveRequestRepository.save(leaveRequest);

        return convertToResponse(updatedRequest);
    }

    private void validateEmployeeId(Long employeeId) {

        if (employeeId == null || employeeId <= 0) {
            throw new LeaveException("Invalid employee ID");
        }
    }

    private void validateLeaveId(Long leaveId) {

        if (leaveId == null || leaveId <= 0) {
            throw new LeaveException("Invalid leave request ID");
        }
    }

    private void validateLeaveType(Long leaveTypeId) {

        if (leaveTypeId == null || leaveTypeId <= 0) {
            throw new LeaveException("Invalid leave type ID");
        }

        if (!leaveTypeRepository.existsById(leaveTypeId)) {
            throw new LeaveException("Leave type not found");
        }
    }

    private void validateLeaveDates(
            LocalDate startDate,
            LocalDate endDate) {

        if (startDate == null || endDate == null) {
            throw new LeaveException(
                    "Start date and end date are required");
        }

        if (endDate.isBefore(startDate)) {
            throw new LeaveException(
                    "End date cannot be before start date");
        }

        if (startDate.isBefore(LocalDate.now())) {
            throw new LeaveException(
                    "Leave cannot be applied for past dates");
        }
    }

    private BigDecimal calculateLeaveDays(
            LocalDate startDate,
            LocalDate endDate) {

        long days = ChronoUnit.DAYS.between(
                startDate,
                endDate) + 1;

        return BigDecimal.valueOf(days).setScale(2);
    }

    private LeaveResponse convertToResponse(
            LeaveRequest leaveRequest) {

        return new LeaveResponse(
                leaveRequest.getId(),
                leaveRequest.getEmployeeId(),
                leaveRequest.getLeaveTypeId(),
                leaveRequest.getStartDate(),
                leaveRequest.getEndDate(),
                leaveRequest.getTotalDays(),
                leaveRequest.getReason(),
                leaveRequest.getStatus(),
                leaveRequest.getApproverId(),
                leaveRequest.getDecisionComment(),
                leaveRequest.getCreatedAt(),
                leaveRequest.getUpdatedAt());
    }
}