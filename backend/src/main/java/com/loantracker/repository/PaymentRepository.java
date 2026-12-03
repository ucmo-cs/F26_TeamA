package com.loantracker.repository;

import com.loantracker.model.Payment;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PaymentRepository extends JpaRepository<Payment, Long> {
    List<Payment> findByLoanIdOrderByPaymentDateDescIdDesc(Long loanId);
    void deleteByLoanId(Long loanId);
}
