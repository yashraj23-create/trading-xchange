package com.example.demo.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;
import java.time.LocalTime;
import java.time.ZoneId;

@Configuration
public class TradingSessionConfig {

    @Bean
    TradingSession tradingSession(
            @Value("${exchange.trading.opens-at:09:15}") String opensAt,
            @Value("${exchange.trading.closes-at:15:30}") String closesAt) {
        return new TradingSession(ZoneId.of("Asia/Kolkata"), LocalTime.parse(opensAt), LocalTime.parse(closesAt));
    }

    @Bean
    Clock tradingClock() {
        return Clock.systemUTC();
    }
}
