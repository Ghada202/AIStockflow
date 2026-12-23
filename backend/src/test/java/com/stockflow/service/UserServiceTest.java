
package com.stockflow.service;

import com.stockflow.entity.User;
import com.stockflow.exception.BusinessException;
import com.stockflow.exception.ResourceNotFoundException;
import com.stockflow.mapper.UserMapper;
import com.stockflow.repository.UserRepository;
import com.stockflow.repository.RoleRepository;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.Mock;
import org.mockito.InjectMocks;
import org.mockito.junit.jupiter.MockitoExtension;

import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private RoleRepository roleRepository;

    @Mock
    private UserMapper userMapper;

    @Mock
    private PasswordEncoder passwordEncoder;

    @InjectMocks
    private UserService userService;

    @Test
    void shouldThrowWhenUserNotFound() {

        when(userRepository.findById(99L))
                .thenReturn(Optional.empty());

        assertThrows(
                ResourceNotFoundException.class,
                () -> userService.getById(99L)
        );
    }

    @Test
    void shouldDeactivateAnotherUser() {

        User user = User.builder()
                .id(2L)
                .active(true)
                .build();

        when(userRepository.findById(2L))
                .thenReturn(Optional.of(user));

        userService.deactivate(2L, 1L);

        assertFalse(user.isActive());
    }

    @Test
    void shouldRejectSelfDeactivation() {

        assertThrows(
                BusinessException.class,
                () -> userService.deactivate(1L, 1L)
        );

        verify(userRepository, never())
                .save(any(User.class));
    }

    @Test
    void shouldRejectIncorrectCurrentPassword() {

        User user = User.builder()
                .id(1L)
                .active(true)
                .passwordHash("encoded-password")
                .build();

        when(userRepository.findById(1L))
                .thenReturn(Optional.of(user));

        when(passwordEncoder.matches(
                "wrong-password",
                "encoded-password"))
                .thenReturn(false);

        assertThrows(
                BusinessException.class,
                () -> userService.changePassword(
                        1L,
                        "wrong-password",
                        "NewPassword123!"
                )
        );

        verify(passwordEncoder, never())
                .encode(anyString());
    }
}
