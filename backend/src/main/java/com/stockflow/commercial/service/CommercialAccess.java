package com.stockflow.commercial.service;

import com.stockflow.entity.User;
import com.stockflow.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class CommercialAccess {
    private final UserRepository userRepository;

    public User actor() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || auth instanceof AnonymousAuthenticationToken
                || !(has(auth, "ROLE_ADMIN") || has(auth, "ROLE_MANAGER") || has(auth, "ROLE_EMPLOYEE"))) {
            throw new AccessDeniedException("Commercial access denied");
        }
        User user = userRepository.findByEmailIgnoreCase(auth.getName())
                .orElseThrow(() -> new AccessDeniedException("Authenticated user not found"));
        if (!user.isActive()) throw new AccessDeniedException("Inactive account");
        return user;
    }

    public User management() {
        User user = actor();
        if (!isManagement()) throw new AccessDeniedException("Management access required");
        return user;
    }

    public User admin() {
        User user = actor();
        if (!has(SecurityContextHolder.getContext().getAuthentication(), "ROLE_ADMIN")) {
            throw new AccessDeniedException("Administrator access required");
        }
        return user;
    }

    public boolean isManagement() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth != null && (has(auth, "ROLE_ADMIN") || has(auth, "ROLE_MANAGER"));
    }

    public void requireOwnerOrManagement(User actor, User owner) {
        if (!isManagement() && !actor.getId().equals(owner.getId())) {
            throw new AccessDeniedException("Only the draft owner or management may change this sale");
        }
    }

    private static boolean has(Authentication auth, String role) {
        return auth != null && auth.getAuthorities().stream().anyMatch(a -> role.equals(a.getAuthority()));
    }
}
