package com.example.demo.service;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.Objects;

public record TradingSession(ZoneId zone, LocalTime opensAt, LocalTime closesAt) {

    public TradingSession {
        Objects.requireNonNull(zone, "zone");
        Objects.requireNonNull(opensAt, "opensAt");
        Objects.requireNonNull(closesAt, "closesAt");

        if (!opensAt.isBefore(closesAt)) {
            throw new IllegalArgumentException("Opening time must be before closing time");
        }
    }

    public boolean isOpenAt(Instant instant) {
        LocalTime localTime = instant.atZone(zone).toLocalTime();
        return !localTime.isBefore(opensAt) && localTime.isBefore(closesAt);
    }

    public Instant closeFor(Instant instant) {
        LocalDate sessionDate = instant.atZone(zone).toLocalDate();
        return sessionDate.atTime(closesAt).atZone(zone).toInstant();
    }
}
