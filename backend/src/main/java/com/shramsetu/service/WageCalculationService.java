package com.shramsetu.service;

import com.shramsetu.dto.Responses.JobSummaryResponse;
import com.shramsetu.dto.Responses.TermWarning;
import com.shramsetu.entity.Job;
import com.shramsetu.entity.Payment;
import com.shramsetu.entity.Workday;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;

@Service
public class WageCalculationService {

    public static final String RECORD_DISCLAIMER =
            "ShramSetu helps you keep your own personal work and wage records. It does not independently verify employer statements, provide legal advice, or guarantee legal enforcement.";

    public JobSummaryResponse calculateSummary(Job job, List<Workday> workdays, List<Payment> payments) {
        int totalCompletedDays = 0;
        if (workdays != null) {
            for (Workday workday : workdays) {
                if (workday.getCompletedDays() != null && workday.getCompletedDays() > 0) {
                    totalCompletedDays += workday.getCompletedDays();
                }
            }
        }

        BigDecimal dailyWage = job.getDailyWage() != null ? job.getDailyWage() : BigDecimal.ZERO;
        BigDecimal expectedEarnings = dailyWage
                .multiply(BigDecimal.valueOf(totalCompletedDays))
                .setScale(2, RoundingMode.HALF_UP);

        BigDecimal totalReceivedPayments = BigDecimal.ZERO;
        if (payments != null) {
            for (Payment payment : payments) {
                if (payment.getAmount() != null && payment.getAmount().compareTo(BigDecimal.ZERO) > 0) {
                    totalReceivedPayments = totalReceivedPayments.add(payment.getAmount());
                }
            }
        }
        totalReceivedPayments = totalReceivedPayments.setScale(2, RoundingMode.HALF_UP);

        BigDecimal rawDifference = expectedEarnings.subtract(totalReceivedPayments);
        boolean isOverpaid = rawDifference.compareTo(BigDecimal.ZERO) < 0;

        BigDecimal outstandingAmount = isOverpaid
                ? BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP)
                : rawDifference.setScale(2, RoundingMode.HALF_UP);

        BigDecimal overpaidAmount = isOverpaid
                ? rawDifference.abs().setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

        String overpaymentExplanation = isOverpaid
                ? String.format(
                        "You have received ₹%s more than your completed workdays' earnings so far. This extra amount may be an advance for upcoming workdays.",
                        overpaidAmount.stripTrailingZeros().toPlainString())
                : null;

        List<TermWarning> termWarnings = analyzeEmploymentTerms(job);

        return new JobSummaryResponse(
                job,
                totalCompletedDays,
                expectedEarnings,
                totalReceivedPayments,
                outstandingAmount,
                overpaidAmount,
                isOverpaid,
                overpaymentExplanation,
                termWarnings,
                RECORD_DISCLAIMER
        );
    }

    public List<TermWarning> analyzeEmploymentTerms(Job job) {
        List<TermWarning> warnings = new ArrayList<>();

        if (job.getDailyWage() == null || job.getDailyWage().compareTo(BigDecimal.ZERO) <= 0) {
            warnings.add(new TermWarning(
                    "UNCLEAR_DAILY_WAGE",
                    "Daily wage is unclear",
                    "No valid daily wage amount is written for this job. Ask and record the exact daily wage in rupees before starting work.",
                    "HIGH"
            ));
        }

        if (job.getPaymentDate() == null && (job.getPaymentTerms() == null || job.getPaymentTerms().isBlank())) {
            warnings.add(new TermWarning(
                    "MISSING_PAYMENT_DATE",
                    "Missing payment date",
                    "No agreed payment date or payment schedule is recorded. Writing down when you will be paid helps prevent confusion later.",
                    "HIGH"
            ));
        }

        if (job.getWorkingHours() == null || job.getWorkingHours().isBlank()) {
            warnings.add(new TermWarning(
                    "MISSING_WORKING_HOURS",
                    "Missing working hours",
                    "Daily working hours (for example, 9 AM to 6 PM or 8 hours/day) are not written. Agreeing on hours helps avoid unpaid extra work.",
                    "MEDIUM"
            ));
        }

        if (job.getResponsibilities() == null || job.getResponsibilities().isBlank()) {
            warnings.add(new TermWarning(
                    "UNCLEAR_RESPONSIBILITIES",
                    "Unclear job responsibilities",
                    "The specific tasks you are hired to do are not listed. Writing down the work scope helps avoid disputes about extra tasks.",
                    "MEDIUM"
            ));
        }

        if (job.getEmployerName() == null || job.getEmployerName().isBlank() || job.getExpectedDuration() == null) {
            warnings.add(new TermWarning(
                    "INCOMPLETE_EMPLOYMENT_INFO",
                    "Incomplete employment details",
                    "Employer or contractor name or expected number of workdays is missing. Adding these makes your personal work log more complete.",
                    "LOW"
            ));
        }

        return warnings;
    }
}
