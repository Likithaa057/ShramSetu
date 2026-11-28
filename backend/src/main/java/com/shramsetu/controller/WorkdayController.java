package com.shramsetu.controller;

import com.shramsetu.dto.Requests.RecordWorkdayRequest;
import com.shramsetu.entity.Workday;
import com.shramsetu.service.WorkdayService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/workdays")
public class WorkdayController {

    private final WorkdayService workdayService;

    public WorkdayController(WorkdayService workdayService) {
        this.workdayService = workdayService;
    }

    @PostMapping
    public ResponseEntity<Workday> recordWorkday(@Valid @RequestBody RecordWorkdayRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(workdayService.recordWorkday(request));
    }

    @GetMapping("/{jobId}")
    public ResponseEntity<List<Workday>> getWorkdays(@PathVariable Long jobId) {
        return ResponseEntity.ok(workdayService.getWorkdaysForJob(jobId));
    }
}
