package com.shramsetu.repository;

import com.shramsetu.entity.Job;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface JobRepository extends JpaRepository<Job, Long> {
    List<Job> findByWorkerIdOrderByCreatedAtDesc(Long workerId);
}
