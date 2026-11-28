package com.shramsetu.repository;

import com.shramsetu.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Long> {
    List<Payment> findByJobIdOrderByPaymentDateDescCreatedAtDesc(Long jobId);
    List<Payment> findByJobWorkerIdOrderByPaymentDateDescCreatedAtDesc(Long workerId);
    Optional<Payment> findByClientRequestId(String clientRequestId);
}
