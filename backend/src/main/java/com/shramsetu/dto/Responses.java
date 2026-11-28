package com.shramsetu.dto;

import com.shramsetu.entity.Job;
import com.shramsetu.entity.Payment;
import com.shramsetu.entity.Workday;
import com.shramsetu.entity.Worker;

import java.math.BigDecimal;
import java.util.List;

public class Responses {

    public record TermWarning(
            String code,
            String title,
            String explanation,
            String severity
    ) {}

    public record JobSummaryResponse(
            Job job,
            int totalCompletedDays,
            BigDecimal expectedEarnings,
            BigDecimal totalReceivedPayments,
            BigDecimal outstandingAmount,
            BigDecimal overpaidAmount,
            boolean isOverpaid,
            String overpaymentExplanation,
            List<TermWarning> termWarnings,
            String disclaimer
    ) {}

    public record WorkerDashboardResponse(
            Worker worker,
            BigDecimal totalExpectedEarnings,
            BigDecimal totalReceivedPayments,
            BigDecimal totalOutstandingAmount,
            BigDecimal totalOverpaidAmount,
            int totalCompletedDays,
            List<JobSummaryResponse> jobs,
            List<Workday> recentWorkdays,
            List<Payment> recentPayments
    ) {}

    public record VoiceParseResponse(
            String intent,
            String originalText,
            String language,
            String workType,
            String jobTitle,
            BigDecimal dailyWage,
            Integer durationDays,
            Integer completedDays,
            BigDecimal paymentAmount,
            String paymentTerms,
            String paymentDate,
            String employerName,
            String workingHours,
            String responsibilities,
            List<String> missingFields,
            String parserNote
    ) {}
}
