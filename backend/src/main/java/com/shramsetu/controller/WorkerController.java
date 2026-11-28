package com.shramsetu.controller;

import com.shramsetu.dto.Requests.WorkerLoginRequest;
import com.shramsetu.dto.Requests.WorkerRegistrationRequest;
import com.shramsetu.dto.Requests.WorkerUpdateRequest;
import com.shramsetu.dto.Responses.WorkerDashboardResponse;
import com.shramsetu.entity.Worker;
import com.shramsetu.service.WorkerService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/workers")
public class WorkerController {

    private final WorkerService workerService;

    public WorkerController(WorkerService workerService) {
        this.workerService = workerService;
    }

    @PostMapping("/register")
    public ResponseEntity<Worker> register(@Valid @RequestBody WorkerRegistrationRequest request) {
        Worker created = workerService.register(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PostMapping("/login")
    public ResponseEntity<Worker> login(@Valid @RequestBody WorkerLoginRequest request) {
        return ResponseEntity.ok(workerService.login(request));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Worker> getWorker(@PathVariable Long id) {
        return ResponseEntity.ok(workerService.getById(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Worker> updateWorker(
            @PathVariable Long id,
            @Valid @RequestBody WorkerUpdateRequest request) {
        return ResponseEntity.ok(workerService.update(id, request));
    }

    @GetMapping("/{id}/dashboard")
    public ResponseEntity<WorkerDashboardResponse> getDashboard(@PathVariable Long id) {
        return ResponseEntity.ok(workerService.getDashboard(id));
    }
}
