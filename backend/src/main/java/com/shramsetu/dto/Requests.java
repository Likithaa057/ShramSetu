package com.shramsetu.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;

public class Requests {

    public record WorkerRegistrationRequest(
            @NotBlank(message = "Full name is required")
            @Size(min = 2, max = 120, message = "Full name must be between 2 and 120 characters")
            String name,

            @NotBlank(message = "Phone number is required")
            @Pattern(regexp = "^[6-9]\\d{9}$", message = "Enter a valid 10-digit Indian mobile number starting with 6-9")
            String phone,

            @NotBlank(message = "Work type is required")
            String workType,

            @NotBlank(message = "Preferred language is required")
            String language,

            @NotNull(message = "Daily wage is required")
            @DecimalMin(value = "50.00", message = "Daily wage must be at least 50 rupees")
            @DecimalMax(value = "100000.00", message = "Daily wage exceeds allowed limit")
            BigDecimal dailyWage,

            @Size(max = 160, message = "Location must be at most 160 characters")
            String location
    ) {}

    public record WorkerLoginRequest(
            @NotBlank(message = "Phone number is required")
            @Pattern(regexp = "^[6-9]\\d{9}$", message = "Enter a valid 10-digit Indian mobile number")
            String phone
    ) {}

    public record WorkerUpdateRequest(
            @NotBlank(message = "Full name is required")
            @Size(min = 2, max = 120)
            String name,

            @NotBlank(message = "Work type is required")
            String workType,

            @NotBlank(message = "Preferred language is required")
            String language,

            @NotNull(message = "Daily wage is required")
            @DecimalMin(value = "50.00")
            @DecimalMax(value = "100000.00")
            BigDecimal dailyWage,

            @Size(max = 160)
            String location
    ) {}

    public record CreateJobRequest(
            @NotNull(message = "Worker ID is required")
            Long workerId,

            @Size(max = 140)
            String employerName,

            @NotBlank(message = "Job title is required")
            @Size(min = 2, max = 160)
            String jobTitle,

            @NotNull(message = "Daily wage is required")
            @DecimalMin(value = "50.00", message = "Daily wage must be at least 50 rupees")
            @DecimalMax(value = "100000.00")
            BigDecimal dailyWage,

            LocalDate startDate,

            @Min(value = 1, message = "Expected duration must be at least 1 day")
            @Max(value = 3650, message = "Expected duration cannot exceed 3650 days")
            Integer expectedDuration,

            @Size(max = 80)
            String workingHours,

            @Size(max = 2000)
            String responsibilities,

            LocalDate paymentDate,

            @Size(max = 240)
            String paymentTerms
    ) {}

    public record UpdateJobStatusRequest(
            @NotBlank(message = "Status is required")
            @Pattern(regexp = "^(ACTIVE|COMPLETED|PAUSED)$", message = "Status must be ACTIVE, COMPLETED, or PAUSED")
            String status
    ) {}

    public record RecordWorkdayRequest(
            @NotNull(message = "Job ID is required")
            Long jobId,

            @NotNull(message = "Completed days is required")
            @Min(value = 1, message = "Completed workdays must be at least 1")
            @Max(value = 365, message = "Completed workdays in one entry cannot exceed 365")
            Integer completedDays,

            LocalDate workDate,

            @Size(max = 240)
            String notes,

            boolean confirmExceedDuration
    ) {}

    public record RecordPaymentRequest(
            @NotNull(message = "Job ID is required")
            Long jobId,

            @NotNull(message = "Payment amount is required")
            @DecimalMin(value = "1.00", message = "Payment amount must be greater than 0")
            @DecimalMax(value = "10000000.00", message = "Payment amount exceeds allowed limit")
            BigDecimal amount,

            LocalDate paymentDate,

            @Size(max = 40)
            String paymentMethod,

            @Size(max = 240)
            String notes,

            @Size(max = 64)
            String clientRequestId
    ) {}

    public record VoiceParseRequest(
            @NotBlank(message = "Speech transcript text is required")
            String text,
            String language,
            String mode
    ) {}
}
