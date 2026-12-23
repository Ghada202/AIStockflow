package org.example.stock.repository;
import org.example.stock.entity.Notification;
import org.example.stock.enums.NotificationType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface NotificationRepository
        extends JpaRepository<Notification, Long> {

    List<Notification> findAllByOrderByCreatedAtDesc();

    List<Notification>
    findByResolvedFalseOrderByCreatedAtDesc();

    List<Notification>
    findByProduct_IdOrderByCreatedAtDesc(Long productId);

    Optional<Notification>
    findByProduct_IdAndResolvedFalse(Long productId);

    List<Notification> findByTypeAndResolvedFalse(
            NotificationType type
    );

    long countByResolvedFalse();
}