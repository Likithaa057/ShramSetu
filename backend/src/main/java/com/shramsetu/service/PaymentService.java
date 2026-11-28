package com.shramsetu.service;

import com.shramsetu.dto.Requests.RecordPaymentRequest;
import com.shramsetu.entity.Job;
import com.shramsetu.entity.Payment;
import com.shramsetu.exception.BadRequestException;
import com.shramsetu.exception.DuplicateResourceException;
import com.shramsetu.exception.ResourceNotFoundException;
import com.shramsetu.repository.JobRepository;
import com.shramsetu.repository.PaymentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Service
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final JobRepository jobRepository;

    public PaymentService(PaymentRepository paymentRepository, JobRepository jobRepository) {
        this.paymentRepository = paymentRepository;
        this.jobRepository = jobRepository;
    }

    @Transactional
    public Payment recordPayment(RecordPaymentRequest request) {
        Job job = jobRepository.findById(request.jobId())
                .orElseThrow(() -> new ResourceNotFoundException("Job not found with id: " + request.jobId()));

        if (request.amount() == null || request.amount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new BadRequestException("Payment amount must be greater than zero.");
        }

        if (request.clientRequestId() != null && !request.clientRequestId().isBlank()) {
            if (paymentRepository.findByClientRequestId(request.clientRequestId().trim()).isPresent()) {
                throw new DuplicateResourceException("This payment confirmation was already recorded.");
            }
        }

        Payment payment = new Payment();
        payment.setJob(job);
        payment.setAmount(request.amount());
        payment.setPaymentDate(request.paymentDate() != null ? request.paymentDate() : LocalDate.now());
        payment.setPaymentMethod(request.paymentMethod() != null && !request.paymentMethod().isBlank()
                ? request.paymentMethod().trim().toUpperCase()
                : "CASH");
        payment.setNotes(request.notes() != null && !request.notes().isBlank() ? request.notes().trim() : null);
        payment.setClientRequestId(request.clientRequestId() != null && !request.clientRequestId().isBlank()
                ? request.clientRequestId().trim()
                : null);

        return paymentRepository.save(payment);
    }

    @Transactional(readOnly = true)
    public List<Payment> getPaymentsForJob(Long jobId) {
        if (!jobRepository.existsById(jobId)) {
            throw new ResourceNotFoundException("Job not found with id: " + jobId);
        }
        return paymentRepository.findByJobIdOrderByPaymentDateDescCreatedAtDesc(jobId);
    }
}
