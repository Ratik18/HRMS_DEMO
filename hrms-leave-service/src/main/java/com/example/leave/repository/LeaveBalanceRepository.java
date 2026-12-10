package com.example.leave.repository;


import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import jakarta.persistence.LockModeType;

import com.example.leave.model.LeaveBalance;

@Repository
public interface LeaveBalanceRepository
        extends JpaRepository<LeaveBalance, Long> {

    List<LeaveBalance> findAllByEmployeeId(Long employeeId);

    List<LeaveBalance> findAllByEmployeeIdAndYear(
            Long employeeId,
            Integer year);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT lb
            FROM LeaveBalance lb
            WHERE lb.employeeId = :employeeId
              AND lb.leaveType.id = :leaveTypeId
              AND lb.year = :year
            """)
    Optional<LeaveBalance> findByEmployeeIdAndLeaveType_IdAndYear(
            @Param("employeeId") Long employeeId,
            @Param("leaveTypeId") Long leaveTypeId,
            @Param("year") Integer year);
}