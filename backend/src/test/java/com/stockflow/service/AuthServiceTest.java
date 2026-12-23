
package com.stockflow.service;

import com.stockflow.dto.auth.LoginRequest;
import com.stockflow.dto.auth.AuthResponse;
import com.stockflow.entity.User;
import com.stockflow.entity.Role;
import com.stockflow.enums.RoleName;
import com.stockflow.repository.UserRepository;
import com.stockflow.security.JwtService;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.Mock;
import org.mockito.InjectMocks;
import org.mockito.junit.jupiter.MockitoExtension;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.Authentication;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private AuthenticationManager authenticationManager;

    @Mock
    private UserRepository userRepository;

    @Mock
    private JwtService jwtService;

    @InjectMocks
    private AuthService authService;

    @Test
    void shouldAuthenticateAndReturnJwt() {

        Role role = Role.builder()
                .id(1L)
                .name(RoleName.ROLE_ADMIN)
                .build();

        User user = User.builder()
                .id(1L)
                .fullName("StockFlow Admin")
                .email("admin@stockflow.tn")
                .role(role)
                .active(true)
                .build();

        LoginRequest request = new LoginRequest(
                "admin@stockflow.tn",
                "TestPassword123!"
        );

        Authentication authentication =
                mock(Authentication.class);

        when(authenticationManager
                .authenticate(any(Authentication.class)))
                .thenReturn(authentication);

        when(userRepository
                .findByEmailIgnoreCase("admin@stockflow.tn"))
                .thenReturn(Optional.of(user));

        when(jwtService.generateToken(user))
                .thenReturn("mock-jwt-token");

        AuthResponse response = authService.login(request);

        assertEquals("mock-jwt-token", response.accessToken());
        assertEquals("Bearer", response.tokenType());
        assertEquals(1L, response.userId());
        assertEquals(RoleName.ROLE_ADMIN, response.role());
    }

    @Test
    void shouldRejectInvalidCredentials() {

        LoginRequest request = new LoginRequest(
                "admin@stockflow.tn",
                "wrong-password"
        );

        when(authenticationManager
                .authenticate(any(Authentication.class)))
                .thenThrow(new BadCredentialsException(
                        "Invalid credentials"
                ));

        assertThrows(
                BadCredentialsException.class,
                () -> authService.login(request)
        );

        verifyNoInteractions(jwtService);
    }
}
