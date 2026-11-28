package com.shramsetu.controller;

import com.shramsetu.dto.Requests.RecordPaymentRequest;
import com.shramsetu.entity.Payment;
import com.shramsetu.service.PaymentService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @PostMapping
    public ResponseEntity<Payment> recordPayment(@Valid @RequestBody RecordPaymentRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(paymentService.recordPayment(request));
    }

    @GetMapping("/{jobId}")
    public ResponseEntity<List<Payment>> getPayments(@PathVariable Long jobId) {
        return ResponseEntity.ok(paymentService.getPaymentsForJob(jobId));
    }
}
