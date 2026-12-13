package com.example.demo.Mapper;

import com.example.demo.dto.OrderResponse;
import com.example.demo.entity.Order;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring")
public interface OrderMapper {

    // Order -> OrderResponse
    @Mapping(target = "userId", source = "user.id")
    @Mapping(target = "stockId", source = "stock.id")
    @Mapping(target = "symbol", source = "stock.symbol")
    OrderResponse toResponse(Order order);
}
