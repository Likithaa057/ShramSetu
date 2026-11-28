package com.shramsetu.service;

import com.shramsetu.dto.Responses.JobSummaryResponse;
import com.shramsetu.entity.Job;
import com.shramsetu.entity.Payment;
import com.shramsetu.entity.Workday;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class WageCalculationServiceTest {

    private final WageCalculationService service = new WageCalculationService();

    @Test
    void calculatesExpectedEarningsAndOutstandingForCompletedDaysOnly() {
        Job job = new Job();
        job.setId(1L);
        job.setJobTitle("Electrician Wiring");
        job.setDailyWage(new BigDecimal("800.00"));
        job.setExpectedDuration(10); // Agreed 10 days, only 5 completed

        Workday w1 = new Workday();
        w1.setCompletedDays(3);
        Workday w2 = new Workday();
        w2.setCompletedDays(2);

        Payment p1 = new Payment();
        p1.setAmount(new BigDecimal("2000.00"));

        JobSummaryResponse summary = service.calculateSummary(job, List.of(w1, w2), List.of(p1));

        assertEquals(5, summary.totalCompletedDays());
        assertEquals(new BigDecimal("4000.00"), summary.expectedEarnings());
        assertEquals(new BigDecimal("2000.00"), summary.totalReceivedPayments());
        assertEquals(new BigDecimal("2000.00"), summary.outstandingAmount());
        assertEquals(new BigDecimal("0.00"), summary.overpaidAmount());
        assertFalse(summary.isOverpaid());
        assertNull(summary.overpaymentExplanation());
    }

    @Test
    void neverDisplaysNegativeOutstandingWhenOverpaid() {
        Job job = new Job();
        job.setId(2L);
        job.setJobTitle("House Painting");
        job.setDailyWage(new BigDecimal("700.00"));

        Workday w1 = new Workday();
        w1.setCompletedDays(2); // Expected = 1400

        Payment p1 = new Payment();
        p1.setAmount(new BigDecimal("2000.00")); // Paid 2000 (600 advance)

        JobSummaryResponse summary = service.calculateSummary(job, List.of(w1), List.of(p1));

        assertEquals(new BigDecimal("1400.00"), summary.expectedEarnings());
        assertEquals(new BigDecimal("2000.00"), summary.totalReceivedPayments());
        assertEquals(new BigDecimal("0.00"), summary.outstandingAmount());
        assertEquals(new BigDecimal("600.00"), summary.overpaidAmount());
        assertTrue(summary.isOverpaid());
        assertNotNull(summary.overpaymentExplanation());
        assertTrue(summary.overpaymentExplanation().contains("600"));
    }

    @Test
    void flagsMissingEmploymentTermsWithoutClaimingLegalAdvice() {
        Job job = new Job();
        job.setId(3L);
        job.setJobTitle("Construction Site Helper");
        job.setDailyWage(new BigDecimal("600.00"));
        job.setPaymentDate(null);
        job.setWorkingHours(null);
        job.setResponsibilities(null);
        job.setEmployerName(null);

        JobSummaryResponse summary = service.calculateSummary(job, List.of(), List.of());

        assertTrue(summary.termWarnings().stream().anyMatch(w -> w.code().equals("MISSING_PAYMENT_DATE")));
        assertTrue(summary.termWarnings().stream().anyMatch(w -> w.code().equals("MISSING_WORKING_HOURS")));
        assertTrue(summary.termWarnings().stream().anyMatch(w -> w.code().equals("UNCLEAR_RESPONSIBILITIES")));
        assertTrue(summary.termWarnings().stream().anyMatch(w -> w.code().equals("INCOMPLETE_EMPLOYMENT_INFO")));
        assertTrue(summary.disclaimer().toLowerCase().contains("does not"));
    }

    @Test
    void clearsTermWarningsWhenAllFieldsProvided() {
        Job job = new Job();
        job.setId(4L);
        job.setJobTitle("Plumber Repair");
        job.setEmployerName("Ramesh Contractor");
        job.setDailyWage(new BigDecimal("850.00"));
        job.setExpectedDuration(7);
        job.setWorkingHours("9 AM to 5 PM");
        job.setResponsibilities("Bathroom pipeline fitting and tap installation");
        job.setPaymentDate(LocalDate.now().plusDays(7));

        JobSummaryResponse summary = service.calculateSummary(job, List.of(), List.of());
        assertTrue(summary.termWarnings().isEmpty());
    }
}
