package org.example.stock.service;

import org.example.stock.dto.supplier.SupplierRequest;
import org.example.stock.dto.supplier.SupplierResponse;
import org.example.stock.entity.Supplier;
import org.example.stock.exception.BusinessException;
import org.example.stock.exception.ResourceNotFoundException;
import org.example.stock.mapper.SupplierMapper;
import org.example.stock.repository.SupplierRepository;
import org.example.stock.repository.ProductRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class SupplierService {

    private final SupplierRepository supplierRepository;
    private final ProductRepository productRepository;
    private final SupplierMapper supplierMapper;

    // Create supplier
    @Transactional
    public SupplierResponse create(SupplierRequest request) {

        Supplier supplier = supplierMapper.toEntity(request);

        supplier.setName(request.name().trim());
        supplier.setActive(true);

        Supplier savedSupplier =
                supplierRepository.save(supplier);

        return supplierMapper.toResponse(savedSupplier);
    }

    // Get all suppliers
    public List<SupplierResponse> getAll() {

        return supplierRepository.findAll()
                .stream()
                .map(supplierMapper::toResponse)
                .toList();
    }

    // Get active suppliers
    public List<SupplierResponse> getActiveSuppliers() {

        return supplierRepository.findByActiveTrue()
                .stream()
                .map(supplierMapper::toResponse)
                .toList();
    }

    // Get supplier by ID
    public SupplierResponse getById(Long id) {

        return supplierMapper.toResponse(findSupplier(id));
    }

    // Search suppliers by name
    public List<SupplierResponse> search(String name) {

        return supplierRepository
                .findByNameContainingIgnoreCaseAndActiveTrue(
                        name.trim()
                )
                .stream()
                .map(supplierMapper::toResponse)
                .toList();
    }

    // Update supplier
    @Transactional
    public SupplierResponse update(
            Long id,
            SupplierRequest request) {

        Supplier supplier = findSupplier(id);

        if (!supplier.isActive()) {
            throw new BusinessException(
                    "Cannot update an archived supplier"
            );
        }

        supplierMapper.updateEntity(supplier, request);

        supplier.setName(request.name().trim());

        Supplier updatedSupplier =
                supplierRepository.save(supplier);

        return supplierMapper.toResponse(updatedSupplier);
    }

    // Archive supplier
    @Transactional
    public void archive(Long id) {

        Supplier supplier = findSupplier(id);

        if (!supplier.isActive()) {
            return;
        }

        if (productRepository.existsBySupplier_IdAndActiveTrue(id)) {

            throw new BusinessException(
                    "Cannot archive a supplier associated " +
                            "with active products"
            );
        }

        supplier.setActive(false);

        supplierRepository.save(supplier);
    }

    // Restore supplier
    @Transactional
    public SupplierResponse restore(Long id) {

        Supplier supplier = findSupplier(id);

        supplier.setActive(true);

        return supplierMapper.toResponse(
                supplierRepository.save(supplier)
        );
    }

    // Count active suppliers
    public long countActiveSuppliers() {

        return supplierRepository.countByActiveTrue();
    }

    // Internal helper method
    private Supplier findSupplier(Long id) {

        return supplierRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Supplier not found with ID: " + id
                        )
                );
    }
}