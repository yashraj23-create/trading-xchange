package com.example.demo.security;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.server.ServerHttpRequest;
import org.springframework.http.server.ServerHttpResponse;
import org.springframework.http.server.ServletServerHttpRequest;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.WebSocketHandler;
import org.springframework.web.socket.server.HandshakeInterceptor;

import java.time.Instant;
import java.util.Map;

@Component
public class JwtHandshakeInterceptor implements HandshakeInterceptor {
    public static final String PATH = "/api/market-depth";
    public static final String PROTOCOL = "apex.depth.v1";
    public static final String EXPIRES_AT = JwtHandshakeInterceptor.class.getName() + ".expiresAt";

    static String bearerProtocol(HttpServletRequest request) {
        String protocols = request.getHeader("Sec-WebSocket-Protocol");
        if (protocols != null) {
            for (String value : protocols.split(",")) {
                String protocol = value.trim();
                if (protocol.startsWith("bearer.")) {
                    return protocol.substring("bearer.".length());
                }
            }
        }
        return null;
    }

    @Override
    public boolean beforeHandshake(ServerHttpRequest request, ServerHttpResponse response,
                                   WebSocketHandler handler, Map<String, Object> attributes) {
        if (!(request instanceof ServletServerHttpRequest servlet) || request.getPrincipal() == null
                || !(servlet.getServletRequest().getAttribute(EXPIRES_AT) instanceof Instant expiry)) {
            return false;
        }
        attributes.put(EXPIRES_AT, expiry);
        return true;
    }

    @Override
    public void afterHandshake(ServerHttpRequest request, ServerHttpResponse response,
                               WebSocketHandler handler, Exception exception) {
    }
}
