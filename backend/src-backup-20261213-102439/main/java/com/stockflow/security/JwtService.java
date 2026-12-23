package org.example.stock.security;

import org.example.stock.entity.User;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;

import java.util.Date;
import java.util.UUID;

@Service
public class JwtService {

    private final SecretKey signingKey;
    private final long jwtExpiration;

    private static final String ISSUER = "stockflow";

    public JwtService(
            @Value("${application.security.jwt.secret-key}")
            String secretKey,

            @Value("${application.security.jwt.expiration}")
            long jwtExpiration) {

        this.signingKey = Keys.hmacShaKeyFor(
                Decoders.BASE64.decode(secretKey)
        );

        if (jwtExpiration <= 0) {
            throw new IllegalArgumentException(
                    "JWT expiration must be positive"
            );
        }

        this.jwtExpiration = jwtExpiration;
    }

    // Generate JWT token
    public String generateToken(User user) {

        Date now = new Date();

        return Jwts.builder()
                .id(UUID.randomUUID().toString())
                .issuer(ISSUER)
                .subject(user.getEmail())
                .claim("userId", user.getId())
                .claim("role", user.getRole().getName().name())
                .issuedAt(now)
                .expiration(
                        new Date(now.getTime() + jwtExpiration)
                )
                .signWith(signingKey, Jwts.SIG.HS256)
                .compact();
    }

    // Extract email
    public String extractUsername(String token) {

        return extractAllClaims(token).getSubject();
    }

    // Extract user ID
    public Long extractUserId(String token) {

        return extractAllClaims(token)
                .get("userId", Long.class);
    }

    // Extract role
    public String extractRole(String token) {

        return extractAllClaims(token)
                .get("role", String.class);
    }

    // Extract expiration date
    public Date extractExpiration(String token) {

        return extractAllClaims(token).getExpiration();
    }

    // Validate JWT token
    public boolean isTokenValid(String token, User user) {

        try {

            Claims claims = extractAllClaims(token);

            Long userId = claims.get("userId", Long.class);

            return user.isActive()
                    && user.getEmail().equals(claims.getSubject())
                    && user.getId().equals(userId)
                    && claims.getExpiration() != null
                    && claims.getExpiration().after(new Date());

        } catch (JwtException | IllegalArgumentException e) {

            return false;
        }
    }

    // Verify signature and extract claims
    private Claims extractAllClaims(String token) {

        return Jwts.parser()
                .verifyWith(signingKey)
                .requireIssuer(ISSUER)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    // Get token expiration duration
    public long getJwtExpiration() {

        return jwtExpiration;
    }
}