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
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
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

    @GetMapping("/api/orders")
    public OrderService.OrderHistory listOrders(@RequestParam(defaultValue = "false") boolean openOnly,
                                                @RequestParam(defaultValue = "0") int page,
                                                @RequestParam(defaultValue = "25") int size,
                                                @AuthenticationPrincipal UserPrinciple principal) {
        return orderService.listOrders(principal.GetUser(), openOnly, page, size);
    }

    @PostMapping("/api/orders")
    public ResponseEntity<OrderResponse> submitOrder(@Valid @RequestBody PlaceOrderRequest request,
                                                     @RequestHeader("Idempotency-Key") UUID idempotencyKey,
                                                     @AuthenticationPrincipal UserPrinciple principal) {
        var submission = orderService.submitOrder(request, idempotencyKey, principal.GetUser());
        return ResponseEntity.status(submission.replayed() ? HttpStatus.OK : HttpStatus.CREATED)
                .body(submission.order());
    }

    @PostMapping("/order")
    public ResponseEntity<OrderResponse> placeOrder(@Valid @RequestBody CreateOrderRequest request,
                                                     @RequestHeader(value = "Idempotency-Key", required = false) UUID key,
                                                     @AuthenticationPrincipal UserPrinciple principal) {
        var submission = orderService.placeLimitOrder(request, key, principal.GetUser());
        return ResponseEntity.status(submission.replayed() ? HttpStatus.OK : HttpStatus.CREATED)
                .body(submission.order());
    }

    @DeleteMapping("/order/{orderId}")
    public OrderResponse cancelOrder(@PathVariable UUID orderId, @AuthenticationPrincipal UserPrinciple principal) {
        return orderService.cancelOrder(orderId, principal.GetUser());
    }

}
