package org.example.stock.service;

import org.example.stock.dto.notification.NotificationResponse;
import org.example.stock.entity.Notification;
import org.example.stock.entity.Product;
import org.example.stock.enums.NotificationType;
import org.example.stock.exception.ResourceNotFoundException;
import org.example.stock.mapper.NotificationMapper;
import org.example.stock.repository.NotificationRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Propagation;

import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final NotificationMapper notificationMapper;

    // Get all notifications
    public List<NotificationResponse> getAll() {

        return notificationRepository
                .findAllByOrderByCreatedAtDesc()
                .stream()
                .map(notificationMapper::toResponse)
                .toList();
    }

    // Get unresolved notifications
    public List<NotificationResponse> getUnresolved() {

        return notificationRepository
                .findByResolvedFalseOrderByCreatedAtDesc()
                .stream()
                .map(notificationMapper::toResponse)
                .toList();
    }

    // Get notification by ID
    public NotificationResponse getById(Long id) {

        Notification notification = notificationRepository
                .findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Notification not found with ID: " + id
                        )
                );

        return notificationMapper.toResponse(notification);
    }

    // Get notifications for a specific product
    public List<NotificationResponse> getByProduct(Long productId) {

        return notificationRepository
                .findByProduct_IdOrderByCreatedAtDesc(productId)
                .stream()
                .map(notificationMapper::toResponse)
                .toList();
    }

    // Count unresolved notifications
    public long countUnresolved() {

        return notificationRepository.countByResolvedFalse();
    }

    // Synchronize product stock notifications
    @Transactional(propagation = Propagation.MANDATORY)
    public void synchronizeStockAlert(Product product) {

        Optional<Notification> existingNotification =
                notificationRepository
                        .findByProduct_IdAndResolvedFalse(
                                product.getId()
                        );

        NotificationType requiredType =
                determineNotificationType(product);

        // Archived product or sufficient stock
        if (requiredType == null) {

            existingNotification.ifPresent(
                    this::resolveNotification
            );

            return;
        }

        // An unresolved notification already exists
        if (existingNotification.isPresent()) {

            Notification notification =
                    existingNotification.get();

            // Same alert type: update message
            if (notification.getType() == requiredType) {

                notification.setMessage(
                        buildMessage(product, requiredType)
                );

                notificationRepository.save(notification);

                return;
            }

            // Different alert type: resolve previous alert
            resolveNotification(notification);

            notificationRepository.flush();
        }

        // Create new notification
        Notification notification = Notification.builder()
                .product(product)
                .type(requiredType)
                .message(buildMessage(product, requiredType))
                .resolved(false)
                .build();

        notificationRepository.save(notification);
    }

    // Determine the required notification type
    private NotificationType determineNotificationType(
            Product product) {

        if (!product.isActive()) {
            return null;
        }

        if (product.getQuantity() == 0) {
            return NotificationType.OUT_OF_STOCK;
        }

        if (product.getQuantity() <= product.getMinStock()) {
            return NotificationType.LOW_STOCK;
        }

        return null;
    }

    // Build notification message
    private String buildMessage(
            Product product,
            NotificationType type) {

        return switch (type) {

            case OUT_OF_STOCK -> String.format(
                    "Product '%s' (SKU: %s) is out of stock.",
                    product.getName(),
                    product.getSku()
            );

            case LOW_STOCK -> String.format(
                    "Low stock for product '%s' (SKU: %s). " +
                            "Available: %d, Minimum: %d.",
                    product.getName(),
                    product.getSku(),
                    product.getQuantity(),
                    product.getMinStock()
            );
        };
    }

    // Resolve an existing notification
    private void resolveNotification(Notification notification) {

        notification.resolve();

        notificationRepository.save(notification);
    }
}