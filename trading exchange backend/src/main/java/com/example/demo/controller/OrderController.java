package com.example.demo.controller;

import com.example.demo.dto.CreateOrderRequest;
import com.example.demo.dto.OrderResponse;
import com.example.demo.dto.PlaceOrderRequest;
import com.example.demo.security.UserPrinciple;
import com.example.demo.service.OrderService;
import lombok.RequiredArgsConstructor;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;

    @PostMapping("/api/orders")
    public ResponseEntity<OrderResponse> submitOrder(@Valid @RequestBody PlaceOrderRequest request,
                                                     @RequestHeader("Idempotency-Key") UUID idempotencyKey,
                                                     @AuthenticationPrincipal UserPrinciple principal) {
        var submission = orderService.submitOrder(request, idempotencyKey, principal.GetUser());
        return ResponseEntity.status(submission.replayed() ? HttpStatus.OK : HttpStatus.CREATED)
                .body(submission.order());
    }

    @PostMapping("/order")
    public ResponseEntity<OrderResponse> placeOrder(@RequestBody CreateOrderRequest request,
                                                     @AuthenticationPrincipal UserPrinciple principal) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(orderService.placeLimitOrder(request, principal.GetUser()));
    }

    @DeleteMapping("/order/{orderId}")
    public OrderResponse cancelOrder(@PathVariable UUID orderId, @AuthenticationPrincipal UserPrinciple principal) {
        return orderService.cancelOrder(orderId, principal.GetUser());
    }

}
