package com.example.demo.Repository;

import com.example.demo.entity.Order;
import com.example.demo.entity.OrderStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.UUID;
import java.util.List;
import java.util.Collection;
import java.util.Optional;

@Repository
public interface OrderRepo extends JpaRepository<Order, UUID> {
    List<Order> findByStockIdAndStatusInOrderByCreatedAtAscIdAsc(UUID stockId, Collection<OrderStatus> statuses);

    Optional<Order> findByUserIdAndIdempotencyKey(UUID userId, UUID idempotencyKey);

    @Query("select o.stock.id from Order o where o.id = :id and o.user.id = :userId")
    Optional<UUID> findOwnedStockId(@Param("id") UUID id, @Param("userId") UUID userId);
}
