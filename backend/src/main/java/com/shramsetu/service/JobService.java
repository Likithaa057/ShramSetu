package com.shramsetu.service;

import com.shramsetu.dto.Requests.CreateJobRequest;
import com.shramsetu.dto.Responses.JobSummaryResponse;
import com.shramsetu.entity.Job;
import com.shramsetu.entity.Payment;
import com.shramsetu.entity.Workday;
import com.shramsetu.entity.Worker;
import com.shramsetu.exception.ResourceNotFoundException;
import com.shramsetu.repository.JobRepository;
import com.shramsetu.repository.PaymentRepository;
import com.shramsetu.repository.WorkdayRepository;
import com.shramsetu.repository.WorkerRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
public class JobService {

    private final JobRepository jobRepository;
    private final WorkerRepository workerRepository;
    private final WorkdayRepository workdayRepository;
    private final PaymentRepository paymentRepository;
    private final WageCalculationService wageCalculationService;

    public JobService(
            JobRepository jobRepository,
            WorkerRepository workerRepository,
            WorkdayRepository workdayRepository,
            PaymentRepository paymentRepository,
            WageCalculationService wageCalculationService) {
        this.jobRepository = jobRepository;
        this.workerRepository = workerRepository;
        this.workdayRepository = workdayRepository;
        this.paymentRepository = paymentRepository;
        this.wageCalculationService = wageCalculationService;
    }

    @Transactional
    public Job createJob(CreateJobRequest request) {
        Worker worker = workerRepository.findById(request.workerId())
                .orElseThrow(() -> new ResourceNotFoundException("Worker not found with id: " + request.workerId()));

        Job job = new Job();
        job.setWorker(worker);
        job.setEmployerName(cleanOptional(request.employerName()));
        job.setJobTitle(request.jobTitle().trim());
        job.setDailyWage(request.dailyWage());
        job.setStartDate(request.startDate() != null ? request.startDate() : LocalDate.now());
        job.setExpectedDuration(request.expectedDuration());
        job.setWorkingHours(cleanOptional(request.workingHours()));
        job.setResponsibilities(cleanOptional(request.responsibilities()));
        job.setPaymentDate(request.paymentDate());
        job.setPaymentTerms(cleanOptional(request.paymentTerms()));
        job.setStatus("ACTIVE");

        return jobRepository.save(job);
    }

    @Transactional(readOnly = true)
    public List<JobSummaryResponse> getJobsForWorker(Long workerId) {
        if (!workerRepository.existsById(workerId)) {
            throw new ResourceNotFoundException("Worker not found with id: " + workerId);
        }
        return jobRepository.findByWorkerIdOrderByCreatedAtDesc(workerId).stream()
                .map(job -> getJobSummary(job.getId()))
                .toList();
    }

    @Transactional(readOnly = true)
    public JobSummaryResponse getJobSummary(Long jobId) {
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Job not found with id: " + jobId));
        List<Workday> workdays = workdayRepository.findByJobIdOrderByWorkDateDescCreatedAtDesc(jobId);
        List<Payment> payments = paymentRepository.findByJobIdOrderByPaymentDateDescCreatedAtDesc(jobId);
        return wageCalculationService.calculateSummary(job, workdays, payments);
    }

    @Transactional
    public Job updateStatus(Long jobId, String status) {
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Job not found with id: " + jobId));
        job.setStatus(status);
        return jobRepository.save(job);
    }

    private String cleanOptional(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
