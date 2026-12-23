package com.stockflow.commercial.service;

import com.stockflow.entity.User;
import com.stockflow.repository.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import java.util.List;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class CommercialAccessTest {
    private final UserRepository users=mock(UserRepository.class);
    private final CommercialAccess access=new CommercialAccess(users);
    @AfterEach void clear() {SecurityContextHolder.clearContext();}

    private void login(String role) {
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(
                "GHADA@example.com",null,List.of(new SimpleGrantedAuthority(role))));
    }

    @Test void resolvesJwtPrincipalCaseInsensitivelyAndRejectsEmployeeManagement() {
        User actor=mock(User.class);when(actor.isActive()).thenReturn(true);
        when(users.findByEmailIgnoreCase("GHADA@example.com")).thenReturn(Optional.of(actor));
        login("ROLE_EMPLOYEE");
        assertSame(actor,access.actor());
        assertThrows(AccessDeniedException.class,access::management);
        verify(users,atLeastOnce()).findByEmailIgnoreCase("GHADA@example.com");
    }

    @Test void rejectsInactiveOrMissingAuthentication() {
        assertThrows(AccessDeniedException.class,access::actor);
        User actor=mock(User.class);when(actor.isActive()).thenReturn(false);
        when(users.findByEmailIgnoreCase("GHADA@example.com")).thenReturn(Optional.of(actor));
        login("ROLE_ADMIN");
        assertThrows(AccessDeniedException.class,access::admin);
    }
}
