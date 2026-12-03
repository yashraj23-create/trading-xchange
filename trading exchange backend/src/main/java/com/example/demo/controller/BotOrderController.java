package com.example.demo.controller;

import com.example.demo.dto.PlaceOrderRequest;
import com.example.demo.service.OrderService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequiredArgsConstructor
public class BotOrderController {
    private final OrderService orderService;

    @PostMapping("/api/bot/orders")
    public OrderService.BotSubmission submit(@Valid @RequestBody PlaceOrderRequest request,
                                             @RequestHeader("Idempotency-Key") UUID key) {
        return orderService.submitBotOrder(request, key);
    }
}
