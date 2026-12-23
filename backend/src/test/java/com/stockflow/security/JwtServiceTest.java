
package com.stockflow.security;

import com.stockflow.entity.User;
import com.stockflow.entity.Role;
import com.stockflow.enums.RoleName;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.Base64;
import java.security.SecureRandom;

import static org.junit.jupiter.api.Assertions.*;

class JwtServiceTest {

    private JwtService jwtService;
    private User user;

    @BeforeEach
    void setUp() {

        byte[] key = new byte[32];
        new SecureRandom().nextBytes(key);

        String secret = Base64.getEncoder()
                .encodeToString(key);

        jwtService = new JwtService(
                secret,
                3600000L
        );

        Role role = Role.builder()
                .id(1L)
                .name(RoleName.ROLE_ADMIN)
                .build();

        user = User.builder()
                .id(1L)
                .email("admin@stockflow.tn")
                .fullName("StockFlow Admin")
                .active(true)
                .role(role)
                .build();
    }

    @Test
    void shouldGenerateJwtToken() {

        String token = jwtService.generateToken(user);

        assertNotNull(token);
        assertFalse(token.isBlank());
        assertEquals(3, token.split("\\.").length);
    }

    @Test
    void shouldExtractUsername() {

        String token = jwtService.generateToken(user);

        assertEquals(
                "admin@stockflow.tn",
                jwtService.extractUsername(token)
        );
    }

    @Test
    void shouldExtractUserId() {

        String token = jwtService.generateToken(user);

        assertEquals(
                1L,
                jwtService.extractUserId(token)
        );
    }

    @Test
    void shouldValidateCorrectToken() {

        String token = jwtService.generateToken(user);

        assertTrue(
                jwtService.isTokenValid(token, user)
        );
    }

    @Test
    void shouldRejectInvalidToken() {

        assertFalse(
                jwtService.isTokenValid(
                        "invalid-token",
                        user
                )
        );
    }

    @Test
    void shouldRejectInactiveUser() {

        String token = jwtService.generateToken(user);

        user.setActive(false);

        assertFalse(
                jwtService.isTokenValid(token, user)
        );
    }

    @Test
    void shouldRejectTokenFromDifferentSigningKey() {

        String token = jwtService.generateToken(user);

        byte[] otherKey = new byte[32];
        new SecureRandom().nextBytes(otherKey);

        JwtService otherService = new JwtService(
                Base64.getEncoder().encodeToString(otherKey),
                3600000L
        );

        assertFalse(
                otherService.isTokenValid(token, user)
        );
    }
}
