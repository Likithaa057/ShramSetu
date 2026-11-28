package com.shramsetu.repository;

import com.shramsetu.entity.Workday;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface WorkdayRepository extends JpaRepository<Workday, Long> {
    List<Workday> findByJobIdOrderByWorkDateDescCreatedAtDesc(Long jobId);
    List<Workday> findByJobWorkerIdOrderByWorkDateDescCreatedAtDesc(Long workerId);
}
