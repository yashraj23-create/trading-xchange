package com.example.demo.Repository;

import com.example.demo.entity.Portfolio;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.UUID;
import java.util.List;
import java.util.Optional;

@Repository
public interface PortfolioRepo extends JpaRepository<Portfolio, UUID> {
    Optional<Portfolio> findByUserIdAndStockId(UUID userId, UUID stockId);

    @EntityGraph(attributePaths = "stock")
    List<Portfolio> findByUserIdAndQuantityGreaterThan(UUID userId, Long quantity);
}
