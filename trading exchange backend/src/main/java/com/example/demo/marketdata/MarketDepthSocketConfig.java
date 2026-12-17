package com.example.demo.marketdata;

import com.example.demo.security.CorsConfig;
import com.example.demo.security.JwtHandshakeInterceptor;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;

@Configuration
@EnableWebSocket
@EnableScheduling
@RequiredArgsConstructor
public class MarketDepthSocketConfig implements WebSocketConfigurer {
    private final MarketDepthSocket socket;
    private final JwtHandshakeInterceptor authentication;

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        registry.addHandler(socket, JwtHandshakeInterceptor.PATH)
                .addInterceptors(authentication)
                .setAllowedOriginPatterns(CorsConfig.ALLOWED_ORIGIN_PATTERNS.toArray(String[]::new));
    }
}
