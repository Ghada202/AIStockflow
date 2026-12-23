package org.example.stock.service;

import org.example.stock.dto.movement.StockMovementRequest;
import org.example.stock.dto.movement.StockMovementResponse;

import org.example.stock.entity.Product;
import org.example.stock.entity.User;
import org.example.stock.entity.StockMovement;

import org.example.stock.enums.MovementType;

import org.example.stock.exception.BusinessException;
import org.example.stock.exception.InsufficientStockException;
import org.example.stock.exception.ResourceNotFoundException;

import org.example.stock.mapper.StockMovementMapper;

import org.example.stock.repository.ProductRepository;
import org.example.stock.repository.UserRepository;
import org.example.stock.repository.StockMovementRepository;
import org.springframework.security.access.prepost.PreAuthorize;
import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class StockMovementService {

    private final StockMovementRepository stockMovementRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final StockMovementMapper stockMovementMapper;
    private final NotificationService notificationService;

    // Create stock movement
    @Transactional
    public StockMovementResponse create(
            StockMovementRequest request,
            Long userId) {

        User user = findUser(userId);

        Product product = productRepository
                .findByIdForUpdate(request.productId())
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Product not found with ID: "
                                        + request.productId()
                        )
                );

        if (!product.isActive()) {
            throw new BusinessException(
                    "Cannot perform movements on an archived product"
            );
        }

        int previousQuantity = product.getQuantity();

        int newQuantity = calculateNewQuantity(
                product,
                request
        );

        int movementQuantity = Math.abs(
                newQuantity - previousQuantity
        );

        // Update product quantity
        product.setQuantity(newQuantity);

        productRepository.save(product);

        // Create movement history
        StockMovement movement = StockMovement.builder()
                .product(product)
                .user(user)
                .type(request.type())
                .quantity(movementQuantity)
                .previousQuantity(previousQuantity)
                .newQuantity(newQuantity)
                .reason(request.reason())
                .build();

        StockMovement savedMovement =
                stockMovementRepository.save(movement);
        @PreAuthorize("""
    hasAnyRole('ADMIN', 'MANAGER')
    or
    (
        hasRole('EMPLOYEE')
        and
        #request.type().name() != 'ADJUSTMENT'
    )
    """)
        @Transactional
        public StockMovementResponse create(
                StockMovementRequest request,
                Long userId) {

        // Synchronize automatic notifications
        notificationService.synchronizeStockAlert(product);

        return stockMovementMapper.toResponse(savedMovement);
    }

    // Calculate new stock quantity
    private int calculateNewQuantity(
            Product product,
            StockMovementRequest request) {

        if (request.type() == null ||
                request.quantity() == null) {

            throw new BusinessException(
                    "Movement type and quantity are required"
            );
        }

        return switch (request.type()) {

            case IN -> calculateEntry(
                    product,
                    request.quantity()
            );

            case OUT -> calculateExit(
                    product,
                    request.quantity()
            );

            case ADJUSTMENT -> calculateAdjustment(
                    product,
                    request.quantity(),
                    request.reason()
            );
        };
    }

    // Stock entry
    private int calculateEntry(
            Product product,
            int quantity) {

        validatePositiveQuantity(quantity);

        long newQuantity =
                (long) product.getQuantity() + quantity;

        if (newQuantity > Integer.MAX_VALUE) {

            throw new BusinessException(
                    "Maximum stock quantity exceeded"
            );
        }

        return (int) newQuantity;
    }

    // Stock exit
    private int calculateExit(
            Product product,
            int quantity) {

        validatePositiveQuantity(quantity);

        if (quantity > product.getQuantity()) {

            throw new InsufficientStockException(
                    product.getName(),
                    product.getQuantity(),
                    quantity
            );
        }

        return product.getQuantity() - quantity;
    }

    // Physical stock adjustment
    private int calculateAdjustment(
            Product product,
            int targetQuantity,
            String reason) {

        if (targetQuantity < 0) {

            throw new BusinessException(
                    "Adjusted quantity cannot be negative"
            );
        }

        if (reason == null || reason.isBlank()) {

            throw new BusinessException(
                    "A reason is required for stock adjustments"
            );
        }

        if (targetQuantity == product.getQuantity()) {

            throw new BusinessException(
                    "Adjustment must change the stock quantity"
            );
        }

        return targetQuantity;
    }

    // Validate entry and exit quantities
    private void validatePositiveQuantity(int quantity) {

        if (quantity <= 0) {

            throw new BusinessException(
                    "Movement quantity must be greater than zero"
            );
        }
    }

    // Get all movements with pagination
    public Page<StockMovementResponse> getAll(
            Pageable pageable) {

        return stockMovementRepository
                .findAll(pageable)
                .map(stockMovementMapper::toResponse);
    }

    // Get movement by ID
    public StockMovementResponse getById(Long id) {

        StockMovement movement = stockMovementRepository
                .findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Stock movement not found with ID: "
                                        + id
                        )
                );

        return stockMovementMapper.toResponse(movement);
    }

    // Get product movement history
    public Page<StockMovementResponse> getByProduct(
            Long productId,
            Pageable pageable) {

        if (!productRepository.existsById(productId)) {

            throw new ResourceNotFoundException(
                    "Product not found with ID: " + productId
            );
        }

        return stockMovementRepository
                .findByProduct_Id(productId, pageable)
                .map(stockMovementMapper::toResponse);
    }

    // Get movements by type
    public Page<StockMovementResponse> getByType(
            MovementType type,
            Pageable pageable) {

        return stockMovementRepository
                .findByType(type, pageable)
                .map(stockMovementMapper::toResponse);
    }

    // Get movements performed by a user
    public Page<StockMovementResponse> getByUser(
            Long userId,
            Pageable pageable) {

        return stockMovementRepository
                .findByUser_Id(userId, pageable)
                .map(stockMovementMapper::toResponse);
    }

    // Count all movements
    public long countMovements() {

        return stockMovementRepository.count();
    }

    // Find active user
    private User findUser(Long userId) {

        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "User not found with ID: " + userId
                        )
                );

        if (!user.isActive()) {

            throw new BusinessException(
                    "Inactive users cannot perform stock movements"
            );
        }

        return user;
    }
}