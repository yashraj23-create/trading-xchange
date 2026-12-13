package com.example.demo.Repository;

import com.example.demo.entity.Order;
import com.example.demo.entity.OrderStatus;
import com.example.demo.entity.OrderSide;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Slice;
import org.springframework.data.jpa.repository.EntityGraph;

import java.math.BigDecimal;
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

    @EntityGraph(attributePaths = "stock")
    Slice<Order> findByUserIdOrderByCreatedAtDescIdDesc(UUID userId, Pageable page);

    @EntityGraph(attributePaths = "stock")
    Slice<Order> findByUserIdAndStatusInOrderByCreatedAtDescIdDesc(
            UUID userId, Collection<OrderStatus> statuses, Pageable page);

    @Query("select sum(o.price * o.remainingQty) from Order o where o.user.id = :userId "
            + "and o.side = :side and o.status in :statuses")
    Optional<BigDecimal> findReservedCash(@Param("userId") UUID userId, @Param("side") OrderSide side,
                                         @Param("statuses") Collection<OrderStatus> statuses);

    Optional<Order> findByUserIdAndIdempotencyKey(UUID userId, UUID idempotencyKey);

    @Query("select o.stock.id from Order o where o.id = :id and o.user.id = :userId")
    Optional<UUID> findOwnedStockId(@Param("id") UUID id, @Param("userId") UUID userId);
}
