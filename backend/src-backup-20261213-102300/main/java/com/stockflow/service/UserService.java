package org.example.stock.service;

import org.example.stock.dto.user.UserRequest;
import org.example.stock.dto.user.UserResponse;

import org.example.stock.entity.User;
import org.example.stock.entity.Role;
import org.example.stock.enums.RoleName;

import org.example.stock.exception.BusinessException;
import org.example.stock.exception.DuplicateResourceException;
import org.example.stock.exception.ResourceNotFoundException;

import org.example.stock.mapper.UserMapper;
import org.example.stock.repository.UserRepository;
import org.example.stock.repository.RoleRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class UserService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;

    // Create user
    @Transactional
    public UserResponse create(UserRequest request) {

        String email = normalizeEmail(request.email());

        if (userRepository.existsByEmailIgnoreCase(email)) {

            throw new DuplicateResourceException(
                    "Email already exists: " + email
            );
        }

        validatePassword(request.password());

        Role role = findRole(request.role());

        User user = new User();

        user.setFullName(request.fullName().trim());
        user.setEmail(email);

        user.setPasswordHash(
                passwordEncoder.encode(request.password())
        );

        user.setRole(role);
        user.setActive(true);

        User savedUser = userRepository.save(user);

        return userMapper.toResponse(savedUser);
    }

    // Get all users
    public List<UserResponse> getAll() {

        return userRepository.findAll()
                .stream()
                .map(userMapper::toResponse)
                .toList();
    }

    // Get active users
    public List<UserResponse> getActiveUsers() {

        return userRepository.findByActiveTrue()
                .stream()
                .map(userMapper::toResponse)
                .toList();
    }

    // Get user by ID
    public UserResponse getById(Long id) {

        return userMapper.toResponse(findUser(id));
    }

    // Get user by email
    public UserResponse getByEmail(String email) {

        User user = userRepository
                .findByEmailIgnoreCase(normalizeEmail(email))
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "User not found"
                        )
                );

        return userMapper.toResponse(user);
    }

    // Update user profile
    @Transactional
    public UserResponse update(
            Long id,
            String fullName,
            String email) {

        User user = findUser(id);

        if (!user.isActive()) {
            throw new BusinessException(
                    "Cannot update an inactive user"
            );
        }

        String normalizedEmail = normalizeEmail(email);

        if (userRepository.existsByEmailIgnoreCaseAndIdNot(
                normalizedEmail, id)) {

            throw new DuplicateResourceException(
                    "Email already exists: " + normalizedEmail
            );
        }

        user.setFullName(fullName.trim());
        user.setEmail(normalizedEmail);

        return userMapper.toResponse(
                userRepository.save(user)
        );
    }

    // Change user role
    @Transactional
    public UserResponse changeRole(
            Long id,
            RoleName roleName,
            Long currentUserId) {

        User user = findUser(id);

        if (id.equals(currentUserId)) {

            throw new BusinessException(
                    "You cannot change your own role"
            );
        }

        user.setRole(findRole(roleName));

        return userMapper.toResponse(
                userRepository.save(user)
        );
    }

    // Deactivate user
    @Transactional
    public void deactivate(
            Long id,
            Long currentUserId) {

        if (id.equals(currentUserId)) {

            throw new BusinessException(
                    "You cannot deactivate your own account"
            );
        }

        User user = findUser(id);

        user.setActive(false);

        userRepository.save(user);
    }

    // Activate user
    @Transactional
    public UserResponse activate(Long id) {

        User user = findUser(id);

        user.setActive(true);

        return userMapper.toResponse(
                userRepository.save(user)
        );
    }

    // Change own password
    @Transactional
    public void changePassword(
            Long id,
            String currentPassword,
            String newPassword) {

        User user = findUser(id);

        if (!user.isActive()) {
            throw new BusinessException(
                    "Account is inactive"
            );
        }

        if (!passwordEncoder.matches(
                currentPassword,
                user.getPasswordHash())) {

            throw new BusinessException(
                    "Current password is incorrect"
            );
        }

        validatePassword(newPassword);

        user.setPasswordHash(
                passwordEncoder.encode(newPassword)
        );

        userRepository.save(user);
    }

    // Count active users
    public long countActiveUsers() {

        return userRepository.countByActiveTrue();
    }

    // Find user
    private User findUser(Long id) {

        return userRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "User not found with ID: " + id
                        )
                );
    }

    // Find role
    private Role findRole(RoleName roleName) {

        return roleRepository.findByName(roleName)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Role not found: " + roleName
                        )
                );
    }

    // Normalize email
    private String normalizeEmail(String email) {

        return email.trim().toLowerCase(Locale.ROOT);
    }

    // Validate password
    private void validatePassword(String password) {

        if (password == null || password.length() < 8) {

            throw new BusinessException(
                    "Password must contain at least 8 characters"
            );
        }

        if (password.getBytes(StandardCharsets.UTF_8).length > 72) {

            throw new BusinessException(
                    "Password must not exceed 72 bytes"
            );
        }
    }
}