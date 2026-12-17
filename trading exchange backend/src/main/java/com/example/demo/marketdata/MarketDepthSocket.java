package com.example.demo.marketdata;

import com.example.demo.security.JwtHandshakeInterceptor;
import com.example.demo.service.OrderService;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.event.EventListener;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.SubProtocolCapable;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.adapter.NativeWebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;
import org.springframework.web.util.UriComponentsBuilder;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Component
@RequiredArgsConstructor
public class MarketDepthSocket extends TextWebSocketHandler implements SubProtocolCapable {
    private static final Logger log = LoggerFactory.getLogger(MarketDepthSocket.class);
    private static final int DEPTH = 20;
    private final OrderService orders;
    private final JsonMapper json;
    private final Map<String, Subscription> subscriptions = new ConcurrentHashMap<>();
    private final Set<UUID> pending = ConcurrentHashMap.newKeySet();

    private record Subscription(WebSocketSession session, UUID stockId, Instant expiresAt) {}

    @Override
    public List<String> getSubProtocols() {
        return List.of(JwtHandshakeInterceptor.PROTOCOL);
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws IOException {
        var parameters = UriComponentsBuilder.fromUri(session.getUri()).build().getQueryParams();
        var expiry = (Instant) session.getAttributes().get(JwtHandshakeInterceptor.EXPIRES_AT);
        UUID stockId;
        try {
            stockId = UUID.fromString(parameters.getFirst("stockId"));
        } catch (IllegalArgumentException | NullPointerException ex) {
            session.close(CloseStatus.POLICY_VIOLATION);
            return;
        }
        if (expiry == null || !Instant.now().isBefore(expiry)) {
            session.close(CloseStatus.POLICY_VIOLATION);
            return;
        }
        if (session instanceof NativeWebSocketSession nativeSession) {
            var transport = nativeSession.getNativeSession(jakarta.websocket.Session.class);
            if (transport != null) {
                transport.getUserProperties().put("org.apache.tomcat.websocket.BLOCKING_SEND_TIMEOUT", 1_000L);
            }
        }
        subscriptions.put(session.getId(), new Subscription(session, stockId, expiry));
        pending.add(stockId);
    }

    @EventListener
    public void onDepthChanged(OrderService.MarketDepthChanged event) {
        pending.add(event.stockId());
    }

    @Scheduled(fixedDelay = 150)
    public void refresh() {
        Instant now = Instant.now();
        for (var subscriber : subscriptions.values()) {
            if (!now.isBefore(subscriber.expiresAt())) {
                disconnect(subscriber.session(), CloseStatus.POLICY_VIOLATION);
            }
        }
        for (UUID stockId : List.copyOf(pending)) {
            if (pending.remove(stockId)) {
                refresh(stockId);
            }
        }
    }

    private void refresh(UUID stockId) {
        var recipients = subscriptions.values().stream()
                .filter(subscription -> subscription.stockId().equals(stockId))
                .toList();
        if (recipients.isEmpty()) {
            return;
        }
        TextMessage message;
        try {
            message = new TextMessage(json.writeValueAsString(orders.marketDepth(stockId, DEPTH)));
        } catch (ResponseStatusException ex) {
            if (ex.getStatusCode() == HttpStatus.NOT_FOUND) {
                recipients.forEach(sub -> disconnect(sub.session(), CloseStatus.POLICY_VIOLATION));
                return;
            }
            log.warn("Could not read market depth for {}", stockId, ex);
            pending.add(stockId);
            return;
        } catch (RuntimeException ex) {
            log.warn("Could not refresh market depth for {}", stockId, ex);
            pending.add(stockId);
            return;
        }
        for (var recipient : recipients) {
            try {
                if (recipient.session().isOpen()) {
                    recipient.session().sendMessage(message);
                }
            } catch (IOException | IllegalStateException ex) {
                disconnect(recipient.session(), CloseStatus.SERVER_ERROR);
            }
        }
    }

    private void disconnect(WebSocketSession session, CloseStatus status) {
        subscriptions.remove(session.getId());
        try {
            session.close(status);
        } catch (IOException ex) {
            log.debug("Could not close market depth session {}", session.getId(), ex);
        }
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        subscriptions.remove(session.getId());
    }

    @Override
    public void handleTransportError(WebSocketSession session, Throwable exception) {
        disconnect(session, CloseStatus.SERVER_ERROR);
    }
}
