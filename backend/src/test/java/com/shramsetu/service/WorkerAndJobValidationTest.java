package com.shramsetu.service;

import com.shramsetu.dto.Requests.*;
import com.shramsetu.entity.Job;
import com.shramsetu.entity.Payment;
import com.shramsetu.entity.Worker;
import com.shramsetu.exception.BadRequestException;
import com.shramsetu.exception.DuplicateResourceException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Transactional
class WorkerAndJobValidationTest {

    @Autowired
    private WorkerService workerService;

    @Autowired
    private JobService jobService;

    @Autowired
    private WorkdayService workdayService;

    @Autowired
    private PaymentService paymentService;

    @Test
    void preventsDuplicatePhoneAndRejectsExceedingDurationWithoutConfirmation() {
        Worker worker = workerService.register(new WorkerRegistrationRequest(
                "Suresh Kumar",
                "9876543210",
                "Electrician",
                "en-IN",
                new BigDecimal("800.00"),
                "Bengaluru"
        ));
        assertNotNull(worker.getId());

        assertThrows(DuplicateResourceException.class, () ->
                workerService.register(new WorkerRegistrationRequest(
                        "Suresh Duplicate",
                        "9876543210",
                        "Electrician",
                        "en-IN",
                        new BigDecimal("800.00"),
                        "Bengaluru"
                ))
        );

        Job job = jobService.createJob(new CreateJobRequest(
                worker.getId(),
                "Anand Builders",
                "House Wiring",
                new BigDecimal("800.00"),
                LocalDate.now(),
                5,
                "9 AM - 6 PM",
                "Complete flat wiring",
                LocalDate.now().plusDays(5),
                "After work is completed"
        ));

        assertThrows(BadRequestException.class, () ->
                workdayService.recordWorkday(new RecordWorkdayRequest(
                        job.getId(),
                        6,
                        LocalDate.now(),
                        "Extra day",
                        false
                ))
        );

        assertDoesNotThrow(() ->
                workdayService.recordWorkday(new RecordWorkdayRequest(
                        job.getId(),
                        6,
                        LocalDate.now(),
                        "Confirmed extra day",
                        true
                ))
        );
    }

    @Test
    void preventsDuplicatePaymentSubmissionUsingClientRequestId() {
        Worker worker = workerService.register(new WorkerRegistrationRequest(
                "Lakshmi Devi",
                "9123456780",
                "Painter",
                "kn-IN",
                new BigDecimal("750.00"),
                "Mysuru"
        ));

        Job job = jobService.createJob(new CreateJobRequest(
                worker.getId(),
                "Kiran",
                "Wall Painting",
                new BigDecimal("750.00"),
                LocalDate.now(),
                4,
                "8 hours/day",
                "Exterior painting",
                null,
                "Weekly"
        ));

        Payment payment = paymentService.recordPayment(new RecordPaymentRequest(
                job.getId(),
                new BigDecimal("1500.00"),
                LocalDate.now(),
                "UPI",
                "Advance",
                "req-unique-101"
        ));
        assertNotNull(payment.getId());

        assertThrows(DuplicateResourceException.class, () ->
                paymentService.recordPayment(new RecordPaymentRequest(
                        job.getId(),
                        new BigDecimal("1500.00"),
                        LocalDate.now(),
                        "UPI",
                        "Advance",
                        "req-unique-101"
                ))
        );
    }
}
