package com.example.demo.security;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Component;
import org.springframework.beans.factory.annotation.Value;

import javax.crypto.SecretKey;
@Component
public class JwtUtil {

    private static final long EXPIRATION_TIME = 1000 * 60 * 60 * 24 * 3;

    private final SecretKey signingKey;
    private final boolean privateSigningKeyConfigured;

    public JwtUtil(@Value("${exchange.jwt.signing-key:${EXCHANGE_JWT_SIGNING_KEY:}}") String configuredKey) {
        privateSigningKeyConfigured = !configuredKey.isBlank();
        signingKey = privateSigningKeyConfigured
                ? Keys.hmacShaKeyFor(configuredKey.getBytes(StandardCharsets.UTF_8))
                : Jwts.SIG.HS256.key().build();
    }

    public boolean hasPrivateSigningKey() {
        return privateSigningKeyConfigured;
    }

    // Generate token
    public String generateToken(UserPrinciple principle) {
        return Jwts.builder()
                .setSubject(principle.getUsername())
                .claim("userId", principle.GetUser().getId())
                .claim("username", principle.GetUser().getUsername())
                .setIssuedAt(new Date())
                .setExpiration(
                        new Date(System.currentTimeMillis() + EXPIRATION_TIME)
                )
                .signWith(signingKey, Jwts.SIG.HS256)
                .compact();
    }

    // Extract username
    public String extractUsername(String token) {
        return parseClaims(token).getSubject();
    }

    // Validate token
    public boolean validateToken(String token, String username) {
        try {
            String extractedUsername = extractUsername(token);
            return username.equals(extractedUsername) && !isTokenExpired(token);
        } catch (JwtException | IllegalArgumentException e) {
            return false;
        }
    }

    Instant expiresAt(String token) {
        return parseClaims(token).getExpiration().toInstant();
    }

    private boolean isTokenExpired(String token) {
        return parseClaims(token).getExpiration().before(new Date());
    }

    private Claims parseClaims(String token) {
        return Jwts.parser()
                .verifyWith(signingKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }
}
