package com.shramsetu.service;

import com.shramsetu.dto.Requests.WorkerLoginRequest;
import com.shramsetu.dto.Requests.WorkerRegistrationRequest;
import com.shramsetu.dto.Requests.WorkerUpdateRequest;
import com.shramsetu.dto.Responses.JobSummaryResponse;
import com.shramsetu.dto.Responses.WorkerDashboardResponse;
import com.shramsetu.entity.Job;
import com.shramsetu.entity.Payment;
import com.shramsetu.entity.Workday;
import com.shramsetu.entity.Worker;
import com.shramsetu.exception.DuplicateResourceException;
import com.shramsetu.exception.ResourceNotFoundException;
import com.shramsetu.repository.JobRepository;
import com.shramsetu.repository.PaymentRepository;
import com.shramsetu.repository.WorkdayRepository;
import com.shramsetu.repository.WorkerRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Service
public class WorkerService {

    private final WorkerRepository workerRepository;
    private final JobRepository jobRepository;
    private final WorkdayRepository workdayRepository;
    private final PaymentRepository paymentRepository;
    private final WageCalculationService wageCalculationService;

    public WorkerService(
            WorkerRepository workerRepository,
            JobRepository jobRepository,
            WorkdayRepository workdayRepository,
            PaymentRepository paymentRepository,
            WageCalculationService wageCalculationService) {
        this.workerRepository = workerRepository;
        this.jobRepository = jobRepository;
        this.workdayRepository = workdayRepository;
        this.paymentRepository = paymentRepository;
        this.wageCalculationService = wageCalculationService;
    }

    @Transactional
    public Worker register(WorkerRegistrationRequest request) {
        String normalizedPhone = request.phone().trim();
        if (workerRepository.existsByPhone(normalizedPhone)) {
            throw new DuplicateResourceException("A worker account with this phone number already exists. Please use Worker Login.");
        }

        Worker worker = new Worker();
        worker.setName(request.name().trim());
        worker.setPhone(normalizedPhone);
        worker.setWorkType(request.workType().trim());
        worker.setLanguage(request.language().trim());
        worker.setDailyWage(request.dailyWage());
        worker.setLocation(request.location() != null ? request.location().trim() : null);

        return workerRepository.save(worker);
    }

    public Worker login(WorkerLoginRequest request) {
        return workerRepository.findByPhone(request.phone().trim())
                .orElseThrow(() -> new ResourceNotFoundException("No worker profile found for that phone number. Please register first."));
    }

    public Worker getById(Long id) {
        return workerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Worker not found with id: " + id));
    }

    @Transactional
    public Worker update(Long id, WorkerUpdateRequest request) {
        Worker worker = getById(id);
        worker.setName(request.name().trim());
        worker.setWorkType(request.workType().trim());
        worker.setLanguage(request.language().trim());
        worker.setDailyWage(request.dailyWage());
        worker.setLocation(request.location() != null ? request.location().trim() : null);
        return workerRepository.save(worker);
    }

    @Transactional(readOnly = true)
    public WorkerDashboardResponse getDashboard(Long workerId) {
        Worker worker = getById(workerId);
        List<Job> jobs = jobRepository.findByWorkerIdOrderByCreatedAtDesc(workerId);

        List<JobSummaryResponse> jobSummaries = new ArrayList<>();
        BigDecimal totalExpected = BigDecimal.ZERO;
        BigDecimal totalReceived = BigDecimal.ZERO;
        BigDecimal totalOutstanding = BigDecimal.ZERO;
        BigDecimal totalOverpaid = BigDecimal.ZERO;
        int totalCompletedDays = 0;

        for (Job job : jobs) {
            List<Workday> workdays = workdayRepository.findByJobIdOrderByWorkDateDescCreatedAtDesc(job.getId());
            List<Payment> payments = paymentRepository.findByJobIdOrderByPaymentDateDescCreatedAtDesc(job.getId());
            JobSummaryResponse summary = wageCalculationService.calculateSummary(job, workdays, payments);
            jobSummaries.add(summary);

            totalExpected = totalExpected.add(summary.expectedEarnings());
            totalReceived = totalReceived.add(summary.totalReceivedPayments());
            totalOutstanding = totalOutstanding.add(summary.outstandingAmount());
            totalOverpaid = totalOverpaid.add(summary.overpaidAmount());
            totalCompletedDays += summary.totalCompletedDays();
        }

        List<Workday> recentWorkdays = workdayRepository.findByJobWorkerIdOrderByWorkDateDescCreatedAtDesc(workerId)
                .stream().limit(10).toList();
        List<Payment> recentPayments = paymentRepository.findByJobWorkerIdOrderByPaymentDateDescCreatedAtDesc(workerId)
                .stream().limit(10).toList();

        return new WorkerDashboardResponse(
                worker,
                totalExpected,
                totalReceived,
                totalOutstanding,
                totalOverpaid,
                totalCompletedDays,
                jobSummaries,
                recentWorkdays,
                recentPayments
        );
    }
}
