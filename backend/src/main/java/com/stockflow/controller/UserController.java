package com.stockflow.controller;

import com.stockflow.dto.user.UserRequest;
import com.stockflow.dto.user.UserResponse;
import com.stockflow.dto.user.UpdateUserRequest;
import com.stockflow.dto.user.ChangeRoleRequest;
import com.stockflow.dto.user.ChangePasswordRequest;

import com.stockflow.service.UserService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;

import org.springframework.web.bind.annotation.*;

import java.util.List;
import io.swagger.v3.oas.annotations.tags.Tag;
@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
@Tag(name = "Users")
public class UserController {

    private final UserService userService;

    // Create user
    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<UserResponse> create(
            @Valid @RequestBody UserRequest request) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(userService.create(request));
    }

    // Get all users
    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<UserResponse>> getAll() {

        return ResponseEntity.ok(
                userService.getAll()
        );
    }

    // Get active users
    @GetMapping("/active")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<UserResponse>> getActiveUsers() {

        return ResponseEntity.ok(
                userService.getActiveUsers()
        );
    }

    // Get user by ID
    @GetMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<UserResponse> getById(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                userService.getById(id)
        );
    }

    // Get current authenticated user
    @GetMapping("/me")
    public ResponseEntity<UserResponse> getCurrentUser(
            Authentication authentication) {

        return ResponseEntity.ok(
                userService.getByEmail(
                        authentication.getName()
                )
        );
    }

    // Update user information
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<UserResponse> update(
            @PathVariable Long id,
            @Valid @RequestBody UpdateUserRequest request) {

        return ResponseEntity.ok(
                userService.update(
                        id,
                        request.fullName(),
                        request.email()
                )
        );
    }

    // Change user role
    @PatchMapping("/{id}/role")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> changeRole(
            @PathVariable Long id,
            @Valid @RequestBody ChangeRoleRequest request,
            Authentication authentication) {

        userService.changeRole(
                id,
                request.role(),
                getCurrentUserId(authentication)
        );

        return ResponseEntity.noContent().build();
    }

    // Deactivate user
    @PatchMapping("/{id}/deactivate")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deactivate(
            @PathVariable Long id,
            Authentication authentication) {

        userService.deactivate(
                id,
                getCurrentUserId(authentication)
        );

        return ResponseEntity.noContent().build();
    }

    // Activate user
    @PatchMapping("/{id}/activate")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> activate(
            @PathVariable Long id) {

        userService.activate(id);

        return ResponseEntity.noContent().build();
    }

    // Change own password
    @PatchMapping("/me/password")
    public ResponseEntity<Void> changePassword(
            @Valid @RequestBody ChangePasswordRequest request,
            Authentication authentication) {

        userService.changePassword(
                getCurrentUserId(authentication),
                request.currentPassword(),
                request.newPassword()
        );

        return ResponseEntity.noContent().build();
    }

    // Retrieve authenticated user's ID
    private Long getCurrentUserId(
            Authentication authentication) {

        return userService
                .getByEmail(authentication.getName())
                .id();
    }
}
