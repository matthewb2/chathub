package com.example.backend.user.security;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;

@Service
public class JwtService {

    private final SecretKey secretKey;
    private final long accessTokenSeconds;
    private final long refreshTokenSeconds;

    public JwtService(
            @Value("${app.jwt.secret:chathub-dev-secret-key-change-me-please-32-bytes-minimum}") String secret,
            @Value("${app.jwt.access-token-seconds:3600}") long accessTokenSeconds,
            @Value("${app.jwt.refresh-token-seconds:1209600}") long refreshTokenSeconds
    ) {
        this.secretKey = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.accessTokenSeconds = accessTokenSeconds;
        this.refreshTokenSeconds = refreshTokenSeconds;
    }

    public String createAccessToken(Long userId, String email) {
        return createToken(userId, email, accessTokenSeconds, "access");
    }

    public String createRefreshToken(Long userId, String email) {
        return createToken(userId, email, refreshTokenSeconds, "refresh");
    }

    private String createToken(Long userId, String email, long seconds, String type) {
        Instant now = Instant.now();
        return Jwts.builder()
                .subject(String.valueOf(userId))
                .claim("email", email)
                .claim("type", type)
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plusSeconds(seconds)))
                .signWith(secretKey)
                .compact();
    }
}
