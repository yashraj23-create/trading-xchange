package com.example.demo.dto;

import com.example.demo.entity.OrderSide;
import com.example.demo.entity.OrderType;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.math.BigDecimal;
import java.util.UUID;

public record PlaceOrderRequest(
        @NotNull UUID stockId,
        @NotNull OrderSide side,
        @NotNull OrderType orderType,
        @NotNull @Positive Long quantity,
        BigDecimal price
) {}
