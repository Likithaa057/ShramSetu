package com.shramsetu.service;

import com.shramsetu.dto.Requests.RecordWorkdayRequest;
import com.shramsetu.entity.Job;
import com.shramsetu.entity.Workday;
import com.shramsetu.exception.BadRequestException;
import com.shramsetu.exception.ResourceNotFoundException;
import com.shramsetu.repository.JobRepository;
import com.shramsetu.repository.WorkdayRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
public class WorkdayService {

    private final WorkdayRepository workdayRepository;
    private final JobRepository jobRepository;

    public WorkdayService(WorkdayRepository workdayRepository, JobRepository jobRepository) {
        this.workdayRepository = workdayRepository;
        this.jobRepository = jobRepository;
    }

    @Transactional
    public Workday recordWorkday(RecordWorkdayRequest request) {
        Job job = jobRepository.findById(request.jobId())
                .orElseThrow(() -> new ResourceNotFoundException("Job not found with id: " + request.jobId()));

        if (request.completedDays() == null || request.completedDays() <= 0) {
            throw new BadRequestException("Completed workdays must be at least 1.");
        }

        List<Workday> existing = workdayRepository.findByJobIdOrderByWorkDateDescCreatedAtDesc(job.getId());
        int currentTotal = existing.stream().mapToInt(Workday::getCompletedDays).sum();
        int newTotal = currentTotal + request.completedDays();

        if (job.getExpectedDuration() != null && newTotal > job.getExpectedDuration() && !request.confirmExceedDuration()) {
            throw new BadRequestException(String.format(
                    "Adding %d days brings total completed days to %d, which exceeds the agreed duration of %d days. Please confirm if you worked extra days.",
                    request.completedDays(), newTotal, job.getExpectedDuration()));
        }

        Workday workday = new Workday();
        workday.setJob(job);
        workday.setCompletedDays(request.completedDays());
        workday.setWorkDate(request.workDate() != null ? request.workDate() : LocalDate.now());
        workday.setNotes(request.notes() != null && !request.notes().isBlank() ? request.notes().trim() : null);

        return workdayRepository.save(workday);
    }

    @Transactional(readOnly = true)
    public List<Workday> getWorkdaysForJob(Long jobId) {
        if (!jobRepository.existsById(jobId)) {
            throw new ResourceNotFoundException("Job not found with id: " + jobId);
        }
        return workdayRepository.findByJobIdOrderByWorkDateDescCreatedAtDesc(jobId);
    }
}
