package com.stockflow.service;

import com.stockflow.dto.transfer.StockTransferRequest;
import com.stockflow.dto.transfer.StockTransferResponse;
import com.stockflow.dto.transfer.StockTransferItemRequest;

import com.stockflow.entity.StockTransfer;
import com.stockflow.entity.StockTransferItem;
import com.stockflow.entity.StockMovement;
import com.stockflow.entity.Warehouse;
import com.stockflow.entity.WarehouseStock;
import com.stockflow.entity.Product;
import com.stockflow.entity.User;

import com.stockflow.enums.TransferStatus;
import com.stockflow.enums.MovementType;

import com.stockflow.exception.BusinessException;
import com.stockflow.exception.ResourceNotFoundException;
import com.stockflow.exception.InsufficientStockException;

import com.stockflow.mapper.StockTransferMapper;

import com.stockflow.repository.StockTransferRepository;
import com.stockflow.repository.WarehouseRepository;
import com.stockflow.repository.WarehouseStockRepository;
import com.stockflow.repository.ProductRepository;
import com.stockflow.repository.UserRepository;
import com.stockflow.repository.StockMovementRepository;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;

import org.springframework.security.access.prepost.PreAuthorize;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.validation.annotation.Validated;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;

import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.Locale;
import java.util.Comparator;

@Service
@RequiredArgsConstructor
@Validated
@Transactional(readOnly = true)
@PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
public class StockTransferService {

    private final StockTransferRepository stockTransferRepository;

    private final WarehouseRepository warehouseRepository;

    private final WarehouseStockRepository warehouseStockRepository;

    private final ProductRepository productRepository;

    private final UserRepository userRepository;

    private final StockMovementRepository stockMovementRepository;

    private final StockTransferMapper stockTransferMapper;

    private final NotificationService notificationService;

    private static final ZoneId TUNISIA_ZONE =
            ZoneId.of("Africa/Tunis");

    private static final int MAX_TRANSFER_ITEMS = 100;

    private static final int MAX_PAGE_SIZE = 100;


    // ==========================================
    // CREATE STOCK TRANSFER
    // ==========================================

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public StockTransferResponse create(
            @NotNull @Valid StockTransferRequest request,
            @NotNull @Positive Long userId
    ) {

        validateTransferRequest(request);

        User user = findActiveUser(userId);

        Long sourceId = request.sourceWarehouseId();

        Long destinationId =
                request.destinationWarehouseId();

        // Lock warehouses in ascending ID order

        Map<Long, Warehouse> warehouses =
                lockWarehouses(sourceId, destinationId);

        Warehouse sourceWarehouse =
                warehouses.get(sourceId);

        Warehouse destinationWarehouse =
                warehouses.get(destinationId);

        // Lock products in ascending ID order

        List<Long> productIds = request.items()
                .stream()
                .map(StockTransferItemRequest::productId)
                .sorted()
                .toList();

        Map<Long, Product> products =
                lockProducts(productIds);

        // Generate unique transfer reference

        String reference = generateReference();

        StockTransfer transfer =
                stockTransferMapper.toEntity(
                        request,
                        sourceWarehouse,
                        destinationWarehouse,
                        user,
                        reference
                );

        // Process transfer items in product ID order

        List<StockTransferItemRequest> sortedItems =
                request.items()
                        .stream()
                        .sorted(Comparator.comparing(
                                StockTransferItemRequest::productId
                        ))
                        .toList();

        for (StockTransferItemRequest itemRequest : sortedItems) {

            Product product =
                    products.get(itemRequest.productId());

            WarehouseStock sourceStock =
                    findSourceStockForUpdate(
                            sourceId,
                            product.getId()
                    );

            validateAvailableStock(
                    sourceStock,
                    itemRequest.quantity(),
                    product
            );

            StockTransferItem item =
                    stockTransferMapper.toItemEntity(
                            itemRequest,
                            product
                    );

            transfer.addItem(item);
        }

        // PENDING transfer: no stock modification

        StockTransfer savedTransfer =
                stockTransferRepository
                        .saveAndFlush(transfer);

        // Create the pending event only after the transfer has an ID.
        notificationService.notifyTransferCreated(savedTransfer);

        return stockTransferMapper.toResponse(
                savedTransfer
        );
    }


    // ==========================================
    // COMPLETE STOCK TRANSFER
    // ==========================================

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public StockTransferResponse complete(
            @NotNull @Positive Long transferId,
            @NotNull @Positive Long userId
    ) {

        User user = findActiveUser(userId);

        // 1. Lock transfer

        StockTransfer transfer =
                findTransferForUpdate(transferId);

        validatePendingTransfer(transfer);

        Long sourceId =
                transfer.getSourceWarehouse().getId();

        Long destinationId =
                transfer.getDestinationWarehouse().getId();

        // 2. Lock warehouses

        Map<Long, Warehouse> warehouses =
                lockWarehouses(sourceId, destinationId);

        Warehouse sourceWarehouse =
                warehouses.get(sourceId);

        Warehouse destinationWarehouse =
                warehouses.get(destinationId);

        // 3. Sort transfer items

        List<StockTransferItem> items =
                transfer.getItems()
                        .stream()
                        .sorted(Comparator.comparing(
                                item -> item.getProduct().getId()
                        ))
                        .toList();

        if (items.isEmpty()) {

            throw new BusinessException(
                    "Transfer contains no products"
            );
        }

        // 4. Lock all products before changing stock

        List<Long> productIds = items.stream()
                .map(item -> item.getProduct().getId())
                .distinct()
                .sorted()
                .toList();

        if (productIds.size() != items.size()) {

            throw new BusinessException(
                    "Transfer contains duplicate products"
            );
        }

        Map<Long, Product> products =
                lockProducts(productIds);

        // 5. Execute all transfer items

        for (StockTransferItem item : items) {

            Product product =
                    products.get(item.getProduct().getId());

            executeTransferItem(
                    transfer,
                    product,
                    sourceWarehouse,
                    destinationWarehouse,
                    item.getQuantity(),
                    user
            );
        }

        // 6. Complete transfer

        transfer.setStatus(
                TransferStatus.COMPLETED
        );

        transfer.setCompletedBy(user);

        transfer.setCompletedAt(
                Instant.now()
        );

        transfer.setCancelledAt(null);

        StockTransfer completedTransfer =
                stockTransferRepository
                        .saveAndFlush(transfer);

        // All items and movements succeeded. Resolve the pending event
        // and persist the completed event in the same transaction.
        notificationService.notifyTransferCompleted(completedTransfer);

        return stockTransferMapper.toResponse(
                completedTransfer
        );
    }


    // ==========================================
    // EXECUTE ONE TRANSFER ITEM
    // ==========================================

    private void executeTransferItem(
            StockTransfer transfer,
            Product product,
            Warehouse sourceWarehouse,
            Warehouse destinationWarehouse,
            Integer quantity,
            User user
    ) {

        if (quantity == null || quantity <= 0) {

            throw new BusinessException(
                    "Transfer quantity must be positive"
            );
        }

        Long productId = product.getId();

        Long sourceId = sourceWarehouse.getId();

        Long destinationId =
                destinationWarehouse.getId();

        // Verify existing global stock consistency

        long globalQuantityBefore =
                warehouseStockRepository
                        .sumQuantityByProduct(productId);

        if (globalQuantityBefore != product.getQuantity()) {

            throw new BusinessException(
                    "Global stock is inconsistent for product: "
                            + product.getSku()
            );
        }

        // Lock stock rows in warehouse ID order

        WarehouseStock sourceStock;

        WarehouseStock destinationStock;

        if (sourceId.compareTo(destinationId) < 0) {

            sourceStock =
                    findSourceStockForUpdate(
                            sourceId,
                            productId
                    );

            destinationStock =
                    findOrCreateDestinationStock(
                            destinationWarehouse,
                            product
                    );

        } else {

            destinationStock =
                    findOrCreateDestinationStock(
                            destinationWarehouse,
                            product
                    );

            sourceStock =
                    findSourceStockForUpdate(
                            sourceId,
                            productId
                    );
        }

        // Validate source stock again

        validateAvailableStock(
                sourceStock,
                quantity,
                product
        );

        int sourcePrevious =
                sourceStock.getQuantity();

        int destinationPrevious =
                destinationStock.getQuantity();

        int sourceNew =
                sourcePrevious - quantity;

        long destinationResult =
                (long) destinationPrevious + quantity;

        // Prevent integer overflow

        if (destinationResult > Integer.MAX_VALUE) {

            throw new BusinessException(
                    "Destination stock exceeds maximum quantity"
            );
        }

        int destinationNew =
                (int) destinationResult;

        // Update source and destination

        sourceStock.setQuantity(sourceNew);

        destinationStock.setQuantity(destinationNew);

        warehouseStockRepository.saveAll(
                List.of(sourceStock, destinationStock)
        );

        warehouseStockRepository.flush();

        // Generate OUT movement

        StockMovement outMovement =
                createTransferMovement(
                        transfer,
                        product,
                        sourceWarehouse,
                        user,
                        MovementType.OUT,
                        quantity,
                        sourcePrevious,
                        sourceNew
                );

        // Generate IN movement

        StockMovement inMovement =
                createTransferMovement(
                        transfer,
                        product,
                        destinationWarehouse,
                        user,
                        MovementType.IN,
                        quantity,
                        destinationPrevious,
                        destinationNew
                );

        stockMovementRepository.saveAll(
                List.of(outMovement, inMovement)
        );

        stockMovementRepository.flush();

        // Verify that global quantity remains unchanged

        long globalQuantityAfter =
                warehouseStockRepository
                        .sumQuantityByProduct(productId);

        if (globalQuantityBefore != globalQuantityAfter) {

            throw new BusinessException(
                    "Transfer changed global stock unexpectedly"
            );
        }

        if (globalQuantityAfter != product.getQuantity()) {

            throw new BusinessException(
                    "Global stock synchronization failed"
            );
        }

        // Global quantity is unchanged, but both local quantities changed.
        // Keep global and both warehouse alerts consistent.
        // Both warehouse locks and the product lock are already held.

        notificationService.synchronizeStockAlert(product);

        // Reuse the existing warehouse ID lock order.
        if (sourceId.compareTo(destinationId) < 0) {
            notificationService.synchronizeWarehouseStockAlert(sourceStock);
            notificationService.synchronizeWarehouseStockAlert(destinationStock);
        } else {
            notificationService.synchronizeWarehouseStockAlert(destinationStock);
            notificationService.synchronizeWarehouseStockAlert(sourceStock);
        }
    }


    // ==========================================
    // CREATE TRANSFER MOVEMENT
    // ==========================================

    private StockMovement createTransferMovement(
            StockTransfer transfer,
            Product product,
            Warehouse warehouse,
            User user,
            MovementType type,
            Integer quantity,
            Integer previousQuantity,
            Integer newQuantity
    ) {

        String reason =
                "Warehouse transfer: "
                        + transfer.getReference();

        return StockMovement.builder()

                .product(product)

                .warehouse(warehouse)

                .transfer(transfer)

                .user(user)

                .type(type)

                .quantity(quantity)

                .previousQuantity(previousQuantity)

                .newQuantity(newQuantity)

                .reason(reason)

                .build();
    }


    // ==========================================
    // CANCEL TRANSFER
    // ==========================================

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public StockTransferResponse cancel(
            @NotNull @Positive Long transferId,
            @NotNull @Positive Long userId
    ) {

        findActiveUser(userId);

        StockTransfer transfer =
                findTransferForUpdate(transferId);

        validatePendingTransfer(transfer);

        transfer.setStatus(
                TransferStatus.CANCELLED
        );

        transfer.setCancelledAt(
                Instant.now()
        );

        transfer.setCompletedAt(null);

        transfer.setCompletedBy(null);

        StockTransfer cancelledTransfer =
                stockTransferRepository
                        .saveAndFlush(transfer);

        // Resolve the pending event and persist the cancellation event.
        notificationService.notifyTransferCancelled(cancelledTransfer);

        return stockTransferMapper.toResponse(
                cancelledTransfer
        );
    }


    // ==========================================
    // GET TRANSFER BY ID
    // ==========================================

    public StockTransferResponse getById(
            @NotNull @Positive Long id
    ) {

        StockTransfer transfer =
                stockTransferRepository
                        .findById(id)
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "Transfer not found: " + id
                                )
                        );

        return stockTransferMapper.toResponse(
                transfer
        );
    }


    // ==========================================
    // GET TRANSFER BY REFERENCE
    // ==========================================

    public StockTransferResponse getByReference(
            String reference
    ) {

        if (reference == null || reference.isBlank()) {

            throw new BusinessException(
                    "Transfer reference is required"
            );
        }

        String normalizedReference =
                reference.trim()
                        .toUpperCase(Locale.ROOT);

        StockTransfer transfer =
                stockTransferRepository
                        .findByReference(normalizedReference)
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "Transfer not found: "
                                                + normalizedReference
                                )
                        );

        return stockTransferMapper.toResponse(
                transfer
        );
    }


    // ==========================================
    // GET ALL TRANSFERS
    // ==========================================

    public Page<StockTransferResponse> getAll(
            Pageable pageable
    ) {

        return stockTransferRepository
                .findAll(normalizePageable(pageable))
                .map(stockTransferMapper::toResponse);
    }


    // ==========================================
    // GET TRANSFERS BY STATUS
    // ==========================================

    public Page<StockTransferResponse> getByStatus(
            @NotNull TransferStatus status,
            Pageable pageable
    ) {

        return stockTransferRepository
                .findByStatus(
                        status,
                        normalizePageable(pageable)
                )
                .map(stockTransferMapper::toResponse);
    }


    // ==========================================
    // GET TRANSFERS BY WAREHOUSE
    // ==========================================

    public Page<StockTransferResponse> getByWarehouse(
            @NotNull @Positive Long warehouseId,
            Pageable pageable
    ) {

        if (!warehouseRepository.existsById(warehouseId)) {

            throw new ResourceNotFoundException(
                    "Warehouse not found: " + warehouseId
            );
        }

        return stockTransferRepository
                .findByWarehouse(
                        warehouseId,
                        normalizePageable(pageable)
                )
                .map(stockTransferMapper::toResponse);
    }


    // ==========================================
    // GET TRANSFERS BY USER
    // ==========================================

    public Page<StockTransferResponse> getByUser(
            @NotNull @Positive Long userId,
            Pageable pageable
    ) {

        if (!userRepository.existsById(userId)) {

            throw new ResourceNotFoundException(
                    "User not found: " + userId
            );
        }

        return stockTransferRepository
                .findByUserId(
                        userId,
                        normalizePageable(pageable)
                )
                .map(stockTransferMapper::toResponse);
    }


    // ==========================================
    // COUNT TRANSFERS
    // ==========================================

    public long countAll() {

        return stockTransferRepository.count();
    }

    public long countByStatus(
            @NotNull TransferStatus status
    ) {

        return stockTransferRepository
                .countByStatus(status);
    }

    public long countPending() {

        return countByStatus(
                TransferStatus.PENDING
        );
    }

    public long countCompleted() {

        return countByStatus(
                TransferStatus.COMPLETED
        );
    }

    public long countCancelled() {

        return countByStatus(
                TransferStatus.CANCELLED
        );
    }


    // ==========================================
    // GENERATE UNIQUE REFERENCE
    // ==========================================

    private String generateReference() {

        int year =
                LocalDate.now(TUNISIA_ZONE)
                        .getYear();

        String uniquePart =
                UUID.randomUUID()
                        .toString()
                        .replace("-", "")
                        .toUpperCase(Locale.ROOT);

        return "TRF-" + year + "-" + uniquePart;
    }


    // ==========================================
    // LOCK WAREHOUSES
    // ==========================================

    private Map<Long, Warehouse> lockWarehouses(
            Long sourceId,
            Long destinationId
    ) {

        if (sourceId.equals(destinationId)) {

            throw new BusinessException(
                    "Source and destination warehouses must be different"
            );
        }

        List<Long> warehouseIds =
                List.of(sourceId, destinationId)
                        .stream()
                        .sorted()
                        .toList();

        Map<Long, Warehouse> warehouses =
                new HashMap<>();

        for (Long warehouseId : warehouseIds) {

            Warehouse warehouse =
                    warehouseRepository
                            .findByIdForUpdate(warehouseId)
                            .orElseThrow(() ->
                                    new ResourceNotFoundException(
                                            "Warehouse not found: "
                                                    + warehouseId
                                    )
                            );

            if (!warehouse.isActive()) {

                throw new BusinessException(
                        "Warehouse is archived: "
                                + warehouse.getCode()
                );
            }

            warehouses.put(
                    warehouseId,
                    warehouse
            );
        }

        return warehouses;
    }


    // ==========================================
    // LOCK PRODUCTS
    // ==========================================

    private Map<Long, Product> lockProducts(
            List<Long> productIds
    ) {

        Map<Long, Product> products =
                new HashMap<>();

        List<Long> sortedIds = productIds.stream()
                .distinct()
                .sorted()
                .toList();

        for (Long productId : sortedIds) {

            Product product =
                    productRepository
                            .findByIdForUpdate(productId)
                            .orElseThrow(() ->
                                    new ResourceNotFoundException(
                                            "Product not found: "
                                                    + productId
                                    )
                            );

            if (!product.isActive()) {

                throw new BusinessException(
                        "Product is archived: "
                                + product.getSku()
                );
            }

            products.put(productId, product);
        }

        return products;
    }


    // ==========================================
    // FIND SOURCE STOCK WITH LOCK
    // ==========================================

    private WarehouseStock findSourceStockForUpdate(
            Long warehouseId,
            Long productId
    ) {

        return warehouseStockRepository
                .findStockForUpdate(
                        warehouseId,
                        productId
                )
                .orElseThrow(() ->
                        new InsufficientStockException(
                                "Product has no stock in source warehouse"
                        )
                );
    }


    // ==========================================
    // FIND OR CREATE DESTINATION STOCK
    // ==========================================

    private WarehouseStock findOrCreateDestinationStock(
            Warehouse warehouse,
            Product product
    ) {

        return warehouseStockRepository
                .findStockForUpdate(
                        warehouse.getId(),
                        product.getId()
                )
                .orElseGet(() -> {

                    WarehouseStock stock =
                            WarehouseStock.builder()

                                    .warehouse(warehouse)

                                    .product(product)

                                    .quantity(0)

                                    .minStock(product.getMinStock())

                                    .build();

                    return warehouseStockRepository
                            .saveAndFlush(stock);
                });
    }


    // ==========================================
    // VALIDATE AVAILABLE STOCK
    // ==========================================

    private void validateAvailableStock(
            WarehouseStock stock,
            Integer requestedQuantity,
            Product product
    ) {

        if (requestedQuantity == null
                || requestedQuantity <= 0) {

            throw new BusinessException(
                    "Transfer quantity must be positive"
            );
        }

        if (stock.getQuantity() < requestedQuantity) {

            throw new InsufficientStockException(
                    "Insufficient stock for product "
                            + product.getSku()
                            + ". Available: "
                            + stock.getQuantity()
                            + ", requested: "
                            + requestedQuantity
            );
        }
    }


    // ==========================================
    // FIND TRANSFER WITH LOCK
    // ==========================================

    private StockTransfer findTransferForUpdate(
            Long id
    ) {

        return stockTransferRepository
                .findByIdForUpdate(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Transfer not found: " + id
                        )
                );
    }


    // ==========================================
    // VALIDATE PENDING STATUS
    // ==========================================

    private void validatePendingTransfer(
            StockTransfer transfer
    ) {

        if (transfer.getStatus()
                != TransferStatus.PENDING) {

            throw new BusinessException(
                    "Only pending transfers can be modified. "
                            + "Current status: "
                            + transfer.getStatus()
            );
        }
    }


    // ==========================================
    // VALIDATE TRANSFER REQUEST
    // ==========================================

    private void validateTransferRequest(
            StockTransferRequest request
    ) {

        if (request.sourceWarehouseId() == null
                || request.destinationWarehouseId() == null) {

            throw new BusinessException(
                    "Source and destination warehouses are required"
            );
        }

        if (request.sourceWarehouseId() <= 0
                || request.destinationWarehouseId() <= 0) {

            throw new BusinessException(
                    "Warehouse IDs must be positive"
            );
        }

        if (request.sourceWarehouseId()
                .equals(request.destinationWarehouseId())) {

            throw new BusinessException(
                    "Source and destination warehouses must be different"
            );
        }

        if (request.items() == null
                || request.items().isEmpty()) {

            throw new BusinessException(
                    "Transfer must contain at least one product"
            );
        }

        if (request.items().size() > MAX_TRANSFER_ITEMS) {

            throw new BusinessException(
                    "Transfer cannot contain more than "
                            + MAX_TRANSFER_ITEMS
                            + " products"
            );
        }

        Set<Long> productIds = new HashSet<>();

        for (StockTransferItemRequest item : request.items()) {

            if (item == null) {

                throw new BusinessException(
                        "Transfer item cannot be null"
                );
            }

            if (item.productId() == null
                    || item.productId() <= 0) {

                throw new BusinessException(
                        "Valid product ID is required"
                );
            }

            if (item.quantity() == null
                    || item.quantity() <= 0) {

                throw new BusinessException(
                        "Transfer quantity must be positive"
                );
            }

            if (!productIds.add(item.productId())) {

                throw new BusinessException(
                        "Duplicate product in transfer: "
                                + item.productId()
                );
            }
        }
    }


    // ==========================================
    // FIND ACTIVE USER
    // ==========================================

    private User findActiveUser(Long userId) {

        User user =
                userRepository
                        .findById(userId)
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "User not found: " + userId
                                )
                        );

        if (!user.isActive()) {

            throw new BusinessException(
                    "User account is inactive"
            );
        }

        return user;
    }


    // ==========================================
    // NORMALIZE PAGINATION
    // ==========================================

    private Pageable normalizePageable(
            Pageable pageable
    ) {

        Sort defaultSort = Sort.by(
                Sort.Order.desc("createdAt"),
                Sort.Order.desc("id")
        );

        if (pageable == null || pageable.isUnpaged()) {

            return PageRequest.of(
                    0,
                    20,
                    defaultSort
            );
        }

        int page = Math.max(
                0,
                pageable.getPageNumber()
        );

        int size = Math.min(
                MAX_PAGE_SIZE,
                Math.max(1, pageable.getPageSize())
        );

        return PageRequest.of(
                page,
                size,
                defaultSort
        );
    }
}
