package org.example.stock.repository;
import org.example.stock.entity.User;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository
        extends JpaRepository<User, Long> {

    Optional<User> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCaseAndIdNot(
            String email,
            Long id
    );

    List<User> findByActiveTrue();

    List<User> findByRole_Name(
            org.example.stock.enums.RoleName roleName
    );

    long countByActiveTrue();
}