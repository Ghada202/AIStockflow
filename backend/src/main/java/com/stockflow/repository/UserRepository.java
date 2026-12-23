
package com.stockflow.repository;

import com.stockflow.entity.User;
import com.stockflow.enums.RoleName;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository
        extends JpaRepository<User, Long> {

    // ==========================================
    // 1. FIND USER BY EMAIL
    // ==========================================

    Optional<User> findByEmail(String email);

    Optional<User> findByEmailIgnoreCase(String email);

    // ==========================================
    // 2. EMAIL EXISTENCE
    // ==========================================

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCaseAndIdNot(
            String email,
            Long id
    );

    // ==========================================
    // 3. ACTIVE USERS
    // ==========================================

    List<User> findByActiveTrue();

    // ==========================================
    // 4. USERS BY ROLE
    // ==========================================

    List<User> findByRole_Name(RoleName roleName);

    // ==========================================
    // 5. USER STATISTICS
    // ==========================================

    long countByActiveTrue();
}
