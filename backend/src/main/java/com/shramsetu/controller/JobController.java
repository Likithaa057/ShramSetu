package com.shramsetu.controller;

import com.shramsetu.dto.Requests.CreateJobRequest;
import com.shramsetu.dto.Requests.UpdateJobStatusRequest;
import com.shramsetu.dto.Responses.JobSummaryResponse;
import com.shramsetu.entity.Job;
import com.shramsetu.service.JobService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/jobs")
public class JobController {

    private final JobService jobService;

    public JobController(JobService jobService) {
        this.jobService = jobService;
    }

    @PostMapping
    public ResponseEntity<Job> createJob(@Valid @RequestBody CreateJobRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(jobService.createJob(request));
    }

    @GetMapping("/{workerId}")
    public ResponseEntity<List<JobSummaryResponse>> getJobsByWorker(@PathVariable Long workerId) {
        return ResponseEntity.ok(jobService.getJobsForWorker(workerId));
    }

    @GetMapping("/{jobId}/summary")
    public ResponseEntity<JobSummaryResponse> getJobSummary(@PathVariable Long jobId) {
        return ResponseEntity.ok(jobService.getJobSummary(jobId));
    }

    @PatchMapping("/{jobId}/status")
    public ResponseEntity<Job> updateStatus(
            @PathVariable Long jobId,
            @Valid @RequestBody UpdateJobStatusRequest request) {
        return ResponseEntity.ok(jobService.updateStatus(jobId, request.status()));
    }
}
