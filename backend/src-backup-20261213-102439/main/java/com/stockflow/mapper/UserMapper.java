package org.example.stock.mapper;

import org.example.stock.entity.User;
import org.example.stock.dto.user.UserResponse;
import org.example.stock.dto.user.UserRequest;
import org.example.stock.entity.Role;
import org.springframework.stereotype.Component;

@Component
public class UserMapper {
    public UserResponse toResponse(User u) {
        return new UserResponse(
                u.getId(),
                u.getFullName(),
                u.getEmail(),
                u.getRole().getName(),
                u.isActive(),
                u.getCreatedAt(),
                u.getUpdatedAt()
        );
    }

    // The service must validate the role and hash the password before calling this method.
    public User toEntity(UserRequest request, Role role, String passwordHash) {
        User user = new User();
        user.setFullName(request.fullName());
        user.setEmail(request.email());
        user.setRole(role);
        user.setPasswordHash(passwordHash);
        user.setActive(request.active() == null || request.active());
        return user;
    }
}