package com.stockflow.service;

import com.stockflow.dto.notification.NotificationResponse;
import com.stockflow.dto.notification.NotificationStatsResponse;

import com.stockflow.entity.Notification;
import com.stockflow.entity.Product;
import com.stockflow.entity.Warehouse;
import com.stockflow.entity.WarehouseStock;
import com.stockflow.entity.StockTransfer;

import com.stockflow.enums.NotificationScope;
import com.stockflow.enums.NotificationType;
import com.stockflow.enums.TransferStatus;

import com.stockflow.exception.BusinessException;
import com.stockflow.exception.ResourceNotFoundException;

import com.stockflow.mapper.NotificationMapper;

import com.stockflow.repository.NotificationRepository;
import com.stockflow.repository.ProductRepository;
import com.stockflow.repository.WarehouseRepository;
import com.stockflow.repository.WarehouseStockRepository;
import com.stockflow.repository.StockTransferRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import org.springframework.security.access.prepost.PreAuthorize;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Isolation;

import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class NotificationService {

    private final NotificationRepository
            notificationRepository;

    private final ProductRepository
            productRepository;

    private final WarehouseRepository
            warehouseRepository;

    private final WarehouseStockRepository
            warehouseStockRepository;

    private final StockTransferRepository
            stockTransferRepository;

    private final NotificationMapper
            notificationMapper;


    // ==========================================
    // GLOBAL STOCK ALERT
    // ==========================================

    @Transactional(propagation = Propagation.MANDATORY)
    public void synchronizeStockAlert(
            Product product
    ) {

        if (product == null || product.getId() == null) {

            throw new BusinessException(
                    "Valid product is required"
            );
        }

        Product lockedProduct =
                findProductForUpdate(product.getId());

        // Archived products must not have
        // unresolved stock notifications.

        if (!lockedProduct.isActive()) {

            resolveProductAlertsInternal(
                    lockedProduct.getId()
            );

            return;
        }

        Optional<Notification> existing =
                notificationRepository
                        .findByProductIdAndScopeAndResolvedFalse(
                                lockedProduct.getId(),
                                NotificationScope.GLOBAL
                        );

        NotificationType requiredType =
                determineGlobalNotificationType(
                        lockedProduct
                );

        String message =
                requiredType == null
                        ? null
                        : buildGlobalMessage(
                        lockedProduct,
                        requiredType
                );

        synchronizeAlert(

                existing,

                requiredType,

                NotificationScope.GLOBAL,

                lockedProduct,

                null,

                message
        );
    }


    // ==========================================
    // LOCAL WAREHOUSE STOCK ALERT
    // ==========================================

    @Transactional(propagation = Propagation.MANDATORY)
    public void synchronizeWarehouseStockAlert(
            WarehouseStock warehouseStock
    ) {

        if (warehouseStock == null
                || warehouseStock.getWarehouse() == null
                || warehouseStock.getProduct() == null) {

            throw new BusinessException(
                    "Valid warehouse stock is required"
            );
        }

        synchronizeWarehouseStockAlertInternal(

                warehouseStock.getWarehouse().getId(),

                warehouseStock.getProduct().getId()
        );
    }


    @Transactional(propagation = Propagation.MANDATORY)
    public void synchronizeWarehouseStockAlert(
            Long warehouseId,
            Long productId
    ) {

        synchronizeWarehouseStockAlertInternal(
                warehouseId,
                productId
        );
    }


    private void synchronizeWarehouseStockAlertInternal(
            Long warehouseId,
            Long productId
    ) {

        validateId(warehouseId, "Warehouse ID");

        validateId(productId, "Product ID");

        // Consistent lock order:
        // Warehouse -> Product

        Warehouse warehouse =
                findWarehouseForUpdate(warehouseId);

        Product product =
                findProductForUpdate(productId);

        Optional<Notification> existing =
                notificationRepository
                        .findByProductIdAndWarehouseIdAndScopeAndResolvedFalse(

                                productId,

                                warehouseId,

                                NotificationScope.WAREHOUSE
                        );

        if (!warehouse.isActive()
                || !product.isActive()) {

            existing.ifPresent(
                    this::resolveNotificationInternal
            );

            return;
        }

        Optional<WarehouseStock> stockOptional =
                warehouseStockRepository
                        .findByWarehouseIdAndProductId(
                                warehouseId,
                                productId
                        );

        if (stockOptional.isEmpty()) {

            existing.ifPresent(
                    this::resolveNotificationInternal
            );

            return;
        }

        WarehouseStock stock =
                stockOptional.get();

        NotificationType requiredType =
                determineWarehouseNotificationType(
                        stock
                );

        String message =
                requiredType == null
                        ? null
                        : buildWarehouseMessage(
                        stock,
                        requiredType
                );

        synchronizeAlert(

                existing,

                requiredType,

                NotificationScope.WAREHOUSE,

                product,

                warehouse,

                message
        );
    }


    // ==========================================
    // SYNCHRONIZE ALERT WITHOUT DUPLICATES
    // ==========================================

    private void synchronizeAlert(

            Optional<Notification> existing,

            NotificationType requiredType,

            NotificationScope scope,

            Product product,

            Warehouse warehouse,

            String message

    ) {

        // Healthy stock:
        // resolve any existing notification.

        if (requiredType == null) {

            existing.ifPresent(
                    this::resolveNotificationInternal
            );

            return;
        }

        if (existing.isPresent()) {

            Notification notification =
                    existing.get();

            // Same alert type:
            // update the message, without duplication.

            if (notification.getType() == requiredType) {

                if (!message.equals(
                        notification.getMessage()
                )) {

                    notification.setMessage(message);

                    notificationRepository.save(
                            notification
                    );
                }

                return;
            }

            // Alert type has changed.
            // Resolve previous notification first.

            resolveNotificationInternal(notification);
        }

        // Create new alert.

        Notification notification =
                Notification.builder()

                        .scope(scope)

                        .type(requiredType)

                        .product(product)

                        .warehouse(warehouse)

                        .message(message)

                        .resolved(false)

                        .build();

        notificationRepository.saveAndFlush(
                notification
        );
    }


    // ==========================================
    // DETERMINE GLOBAL ALERT TYPE
    // ==========================================

    private NotificationType
    determineGlobalNotificationType(
            Product product
    ) {

        int quantity = product.getQuantity();

        int minStock = product.getMinStock();

        if (quantity == 0) {

            return NotificationType.OUT_OF_STOCK;
        }

        if (quantity <= minStock) {

            return NotificationType.LOW_STOCK;
        }

        return null;
    }


    // ==========================================
    // DETERMINE LOCAL ALERT TYPE
    // ==========================================

    private NotificationType
    determineWarehouseNotificationType(
            WarehouseStock stock
    ) {

        int quantity = stock.getQuantity();

        int minStock = stock.getMinStock();

        if (quantity == 0) {

            return NotificationType
                    .WAREHOUSE_OUT_OF_STOCK;
        }

        if (quantity <= minStock) {

            return NotificationType
                    .WAREHOUSE_LOW_STOCK;
        }

        return null;
    }


    // ==========================================
    // TRANSFER CREATED
    // ==========================================

    @Transactional(propagation = Propagation.MANDATORY)
    public void notifyTransferCreated(
            StockTransfer transfer
    ) {

        StockTransfer lockedTransfer =
                lockTransfer(transfer);

        if (lockedTransfer.getStatus()
                != TransferStatus.PENDING) {

            throw new BusinessException(
                    "Transfer must be pending"
            );
        }

        createTransferNotification(

                lockedTransfer,

                NotificationType.TRANSFER_PENDING,

                "Stock transfer "
                        + lockedTransfer.getReference()
                        + " is pending from "
                        + lockedTransfer
                        .getSourceWarehouse()
                        .getName()
                        + " to "
                        + lockedTransfer
                        .getDestinationWarehouse()
                        .getName()
        );
    }


    // ==========================================
    // TRANSFER COMPLETED
    // ==========================================

    @Transactional(propagation = Propagation.MANDATORY)
    public void notifyTransferCompleted(
            StockTransfer transfer
    ) {

        StockTransfer lockedTransfer =
                lockTransfer(transfer);

        if (lockedTransfer.getStatus()
                != TransferStatus.COMPLETED) {

            throw new BusinessException(
                    "Transfer must be completed"
            );
        }

        resolvePendingTransferNotification(
                lockedTransfer.getId()
        );

        createTransferNotification(

                lockedTransfer,

                NotificationType.TRANSFER_COMPLETED,

                "Stock transfer "
                        + lockedTransfer.getReference()
                        + " completed successfully. "
                        + "Transferred units: "
                        + lockedTransfer.getTotalQuantity()
        );
    }


    // ==========================================
    // TRANSFER CANCELLED
    // ==========================================

    @Transactional(propagation = Propagation.MANDATORY)
    public void notifyTransferCancelled(
            StockTransfer transfer
    ) {

        StockTransfer lockedTransfer =
                lockTransfer(transfer);

        if (lockedTransfer.getStatus()
                != TransferStatus.CANCELLED) {

            throw new BusinessException(
                    "Transfer must be cancelled"
            );
        }

        resolvePendingTransferNotification(
                lockedTransfer.getId()
        );

        createTransferNotification(

                lockedTransfer,

                NotificationType.TRANSFER_CANCELLED,

                "Stock transfer "
                        + lockedTransfer.getReference()
                        + " has been cancelled"
        );
    }


    // ==========================================
    // CREATE TRANSFER NOTIFICATION
    // ==========================================

    private void createTransferNotification(

            StockTransfer transfer,

            NotificationType type,

            String message

    ) {

        boolean alreadyExists =
                notificationRepository
                        .findByTransferIdAndType(
                                transfer.getId(),
                                type
                        )
                        .isPresent();

        // Transfer events are idempotent.

        if (alreadyExists) {

            return;
        }

        Notification notification =
                Notification.builder()

                        .scope(
                                NotificationScope.TRANSFER
                        )

                        .type(type)

                        .transfer(transfer)

                        .message(message)

                        .resolved(false)

                        .build();

        notificationRepository.saveAndFlush(
                notification
        );
    }


    private void resolvePendingTransferNotification(
            Long transferId
    ) {

        notificationRepository
                .findByTransferIdAndType(

                        transferId,

                        NotificationType.TRANSFER_PENDING
                )

                .ifPresent(
                        this::resolveNotificationInternal
                );
    }


    // ==========================================
    // RESOLVE PRODUCT ALERTS
    // ==========================================

    @Transactional(propagation = Propagation.MANDATORY)
    public void resolveProductAlerts(
            Long productId
    ) {

        Product product =
                findProductForUpdate(productId);

        if (product.isActive()) {

            throw new BusinessException(
                    "Product must be archived"
            );
        }

        resolveProductAlertsInternal(productId);
    }


    private void resolveProductAlertsInternal(
            Long productId
    ) {

        List<Notification> notifications =
                notificationRepository
                        .findByProductIdAndResolvedFalse(
                                productId
                        );

        notifications.forEach(
                Notification::resolve
        );

        notificationRepository.saveAll(
                notifications
        );

        notificationRepository.flush();
    }


    // ==========================================
    // RESOLVE WAREHOUSE ALERTS
    // ==========================================

    @Transactional(propagation = Propagation.MANDATORY)
    public void resolveWarehouseAlerts(
            Long warehouseId
    ) {

        Warehouse warehouse =
                findWarehouseForUpdate(warehouseId);

        if (warehouse.isActive()) {

            throw new BusinessException(
                    "Warehouse must be archived"
            );
        }

        List<Notification> notifications =
                notificationRepository
                        .findByWarehouseIdAndResolvedFalse(
                                warehouseId
                        );

        // Acquire product locks in ascending order.
        // This also serializes against product archiving.

        notifications.stream()

                .map(Notification::getProduct)

                .filter(product -> product != null)

                .map(Product::getId)

                .distinct()

                .sorted()

                .forEach(this::findProductForUpdate);

        // Reload unresolved notifications after locking.

        List<Notification> currentNotifications =
                notificationRepository
                        .findByWarehouseIdAndResolvedFalse(
                                warehouseId
                        );

        currentNotifications.forEach(
                Notification::resolve
        );

        notificationRepository.saveAll(
                currentNotifications
        );

        notificationRepository.flush();
    }


    // ==========================================
    // RESOLVE INTERNAL NOTIFICATION
    // ==========================================

    private void resolveNotificationInternal(
            Notification notification
    ) {

        if (notification.isResolved()) {

            return;
        }

        notification.resolve();

        // Flush before creating a replacement alert.
        // Required by partial unique indexes.

        notificationRepository.saveAndFlush(
                notification
        );
    }


    // ==========================================
    // MANUAL ACKNOWLEDGEMENT
    // ==========================================

    @Transactional(isolation = Isolation.READ_COMMITTED)
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public NotificationResponse resolve(
            Long notificationId
    ) {

        Notification notification =
                findNotification(notificationId);

        if (notification.getScope()
                != NotificationScope.TRANSFER) {

            throw new BusinessException(
                    "Stock alerts are resolved automatically"
            );
        }

        if (notification.getType()
                == NotificationType.TRANSFER_PENDING) {

            throw new BusinessException(
                    "Pending transfer alerts are resolved "
                            + "when the transfer is completed "
                            + "or cancelled"
            );
        }

        lockTransfer(notification.getTransfer());

        resolveNotificationInternal(notification);

        return notificationMapper.toResponse(
                notification
        );
    }


    // Compatibility alias

    @Transactional(isolation = Isolation.READ_COMMITTED)
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public NotificationResponse resolveNotification(
            Long notificationId
    ) {

        return resolve(notificationId);
    }


    // ==========================================
    // GET ALL NOTIFICATIONS - LEGACY API
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public List<NotificationResponse> getAll() {

        return notificationRepository

                .findAllByOrderByCreatedAtDescIdDesc()

                .stream()

                .map(notificationMapper::toResponse)

                .toList();
    }


    // ==========================================
    // GET ALL NOTIFICATIONS - PAGINATION
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public Page<NotificationResponse> getAll(
            Pageable pageable
    ) {

        return notificationRepository

                .searchNotifications(
                        null,
                        null,
                        null,
                        pageable
                )

                .map(notificationMapper::toResponse);
    }


    // ==========================================
    // GET UNRESOLVED NOTIFICATIONS
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public List<NotificationResponse> getUnresolved() {

        return notificationRepository

                .findByResolvedFalseOrderByCreatedAtDescIdDesc()

                .stream()

                .map(notificationMapper::toResponse)

                .toList();
    }


    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public Page<NotificationResponse> getUnresolved(
            Pageable pageable
    ) {

        return notificationRepository

                .findByResolvedFalse(pageable)

                .map(notificationMapper::toResponse);
    }


    // ==========================================
    // GET NOTIFICATION BY ID
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public NotificationResponse getById(
            Long id
    ) {

        return notificationMapper.toResponse(
                findNotification(id)
        );
    }


    // ==========================================
    // GET NOTIFICATIONS BY PRODUCT
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public List<NotificationResponse> getByProduct(
            Long productId
    ) {

        validateId(productId, "Product ID");

        if (!productRepository.existsById(productId)) {

            throw new ResourceNotFoundException(
                    "Product not found: " + productId
            );
        }

        return notificationRepository

                .findByProductIdOrderByCreatedAtDescIdDesc(
                        productId
                )

                .stream()

                .map(notificationMapper::toResponse)

                .toList();
    }


    // ==========================================
    // GET NOTIFICATIONS BY WAREHOUSE
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public Page<NotificationResponse> getByWarehouse(

            Long warehouseId,

            Pageable pageable

    ) {

        validateId(warehouseId, "Warehouse ID");

        if (!warehouseRepository.existsById(warehouseId)) {

            throw new ResourceNotFoundException(
                    "Warehouse not found: " + warehouseId
            );
        }

        return notificationRepository

                .findByWarehouseId(
                        warehouseId,
                        pageable
                )

                .map(notificationMapper::toResponse);
    }


    // ==========================================
    // GET NOTIFICATIONS BY TRANSFER
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public Page<NotificationResponse> getByTransfer(

            Long transferId,

            Pageable pageable

    ) {

        validateId(transferId, "Transfer ID");

        if (!stockTransferRepository.existsById(transferId)) {

            throw new ResourceNotFoundException(
                    "Transfer not found: " + transferId
            );
        }

        return notificationRepository

                .findByTransferId(
                        transferId,
                        pageable
                )

                .map(notificationMapper::toResponse);
    }


    // ==========================================
    // FILTER BY SCOPE
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public Page<NotificationResponse> getByScope(

            NotificationScope scope,

            Pageable pageable

    ) {

        if (scope == null) {

            throw new BusinessException(
                    "Notification scope is required"
            );
        }

        return notificationRepository

                .findByScope(
                        scope,
                        pageable
                )

                .map(notificationMapper::toResponse);
    }


    // ==========================================
    // FILTER BY TYPE
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public Page<NotificationResponse> getByType(

            NotificationType type,

            Pageable pageable

    ) {

        if (type == null) {

            throw new BusinessException(
                    "Notification type is required"
            );
        }

        return notificationRepository

                .findByType(
                        type,
                        pageable
                )

                .map(notificationMapper::toResponse);
    }


    // ==========================================
    // ADVANCED SEARCH
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public Page<NotificationResponse> search(

            NotificationScope scope,

            NotificationType type,

            Boolean resolved,

            Pageable pageable

    ) {

        return notificationRepository

                .searchNotifications(
                        scope,
                        type,
                        resolved,
                        pageable
                )

                .map(notificationMapper::toResponse);
    }


    // ==========================================
    // NOTIFICATION COUNTERS
    // ==========================================

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public long count() {

        return notificationRepository.count();
    }


    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public long countUnresolved() {

        return notificationRepository
                .countByResolvedFalse();
    }


    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public long countGlobalUnresolved() {

        return notificationRepository

                .countByScopeAndResolvedFalse(
                        NotificationScope.GLOBAL
                );
    }


    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public long countWarehouseUnresolved() {

        return notificationRepository

                .countByScopeAndResolvedFalse(
                        NotificationScope.WAREHOUSE
                );
    }


    // ==========================================
    // NOTIFICATION STATISTICS
    // ==========================================

    @Transactional(
            readOnly = true,
            isolation = Isolation.REPEATABLE_READ
    )
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public NotificationStatsResponse getStats() {

        return new NotificationStatsResponse(

                notificationRepository.count(),

                notificationRepository
                        .countByResolvedFalse(),

                notificationRepository
                        .countByResolvedTrue(),

                countOpenType(
                        NotificationType.LOW_STOCK
                ),

                countOpenType(
                        NotificationType.OUT_OF_STOCK
                ),

                countOpenType(
                        NotificationType.WAREHOUSE_LOW_STOCK
                ),

                countOpenType(
                        NotificationType.WAREHOUSE_OUT_OF_STOCK
                ),

                countOpenType(
                        NotificationType.TRANSFER_PENDING
                ),

                countOpenType(
                        NotificationType.TRANSFER_COMPLETED
                ),

                countOpenType(
                        NotificationType.TRANSFER_CANCELLED
                )
        );
    }


    private long countOpenType(
            NotificationType type
    ) {

        return notificationRepository

                .countByTypeAndResolvedFalse(type);
    }


    // ==========================================
    // BUILD GLOBAL ALERT MESSAGE
    // ==========================================

    private String buildGlobalMessage(

            Product product,

            NotificationType type

    ) {

        if (type == NotificationType.OUT_OF_STOCK) {

            return "Product "
                    + product.getName()
                    + " (" + product.getSku() + ")"
                    + " is globally out of stock";
        }

        return "Global low stock for "
                + product.getName()
                + " (" + product.getSku() + ")"
                + ". Quantity: "
                + product.getQuantity()
                + ", minimum stock: "
                + product.getMinStock();
    }


    // ==========================================
    // BUILD WAREHOUSE ALERT MESSAGE
    // ==========================================

    private String buildWarehouseMessage(

            WarehouseStock stock,

            NotificationType type

    ) {

        String productName =
                stock.getProduct().getName();

        String warehouseName =
                stock.getWarehouse().getName();

        if (type ==
                NotificationType.WAREHOUSE_OUT_OF_STOCK) {

            return "Product "
                    + productName
                    + " is out of stock in "
                    + warehouseName;
        }

        return "Low stock for "
                + productName
                + " in "
                + warehouseName
                + ". Quantity: "
                + stock.getQuantity()
                + ", minimum stock: "
                + stock.getMinStock();
    }


    // ==========================================
    // FIND NOTIFICATION
    // ==========================================

    private Notification findNotification(
            Long id
    ) {

        validateId(id, "Notification ID");

        return notificationRepository

                .findById(id)

                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Notification not found: " + id
                        )
                );
    }


    // ==========================================
    // LOCK PRODUCT
    // ==========================================

    private Product findProductForUpdate(
            Long productId
    ) {

        validateId(productId, "Product ID");

        return productRepository

                .findByIdForUpdate(productId)

                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Product not found: "
                                        + productId
                        )
                );
    }


    // ==========================================
    // LOCK WAREHOUSE
    // ==========================================

    private Warehouse findWarehouseForUpdate(
            Long warehouseId
    ) {

        validateId(warehouseId, "Warehouse ID");

        return warehouseRepository

                .findByIdForUpdate(warehouseId)

                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Warehouse not found: "
                                        + warehouseId
                        )
                );
    }


    // ==========================================
    // LOCK TRANSFER
    // ==========================================

    private StockTransfer lockTransfer(
            StockTransfer transfer
    ) {

        if (transfer == null
                || transfer.getId() == null) {

            throw new BusinessException(
                    "Valid transfer is required"
            );
        }

        return stockTransferRepository

                .findByIdForUpdate(transfer.getId())

                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Transfer not found: "
                                        + transfer.getId()
                        )
                );
    }


    // ==========================================
    // VALIDATE ID
    // ==========================================

    private void validateId(

            Long id,

            String fieldName

    ) {

        if (id == null || id <= 0) {

            throw new BusinessException(
                    fieldName + " must be positive"
            );
        }
    }
}