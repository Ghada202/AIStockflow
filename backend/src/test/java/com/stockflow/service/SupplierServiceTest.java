
package com.stockflow.service;

import com.stockflow.dto.supplier.SupplierResponse;
import com.stockflow.entity.Supplier;
import com.stockflow.exception.BusinessException;
import com.stockflow.exception.ResourceNotFoundException;
import com.stockflow.mapper.SupplierMapper;
import com.stockflow.repository.SupplierRepository;
import com.stockflow.repository.ProductRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.Mock;
import org.mockito.InjectMocks;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;
import java.util.List;
import java.time.Instant;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SupplierServiceTest {

    @Mock
    private SupplierRepository supplierRepository;

    @Mock
    private ProductRepository productRepository;

    @Mock
    private SupplierMapper supplierMapper;

    @InjectMocks
    private SupplierService supplierService;

    private Supplier supplier;
    private SupplierResponse response;

    @BeforeEach
    void setUp() {

        supplier = Supplier.builder()
                .id(1L)
                .name("Tech Distribution")
                .contactName("Ahmed")
                .email("contact@example.com")
                .phone("+21620000000")
                .address("Tunis")
                .taxNumber("TEST123")
                .active(true)
                .build();

        response = new SupplierResponse(
                1L,
                "Tech Distribution",
                "Ahmed",
                "contact@example.com",
                "+21620000000",
                "Tunis",
                "TEST123",
                true,
                Instant.now(),
                Instant.now()
        );
    }

    @Test
    void shouldReturnSupplierById() {

        when(supplierRepository.findById(1L))
                .thenReturn(Optional.of(supplier));

        when(supplierMapper.toResponse(supplier))
                .thenReturn(response);

        SupplierResponse result =
                supplierService.getById(1L);

        assertEquals("Tech Distribution", result.name());
        assertTrue(result.active());
    }

    @Test
    void shouldThrowWhenSupplierNotFound() {

        when(supplierRepository.findById(99L))
                .thenReturn(Optional.empty());

        assertThrows(
                ResourceNotFoundException.class,
                () -> supplierService.getById(99L)
        );
    }

    @Test
    void shouldReturnActiveSuppliers() {

        when(supplierRepository.findByActiveTrue())
                .thenReturn(List.of(supplier));

        when(supplierMapper.toResponse(supplier))
                .thenReturn(response);

        List<SupplierResponse> result =
                supplierService.getActiveSuppliers();

        assertEquals(1, result.size());
        assertTrue(result.get(0).active());
    }

    @Test
    void shouldSearchSuppliersByName() {

        when(supplierRepository
                .findByNameContainingIgnoreCaseAndActiveTrue("Tech"))
                .thenReturn(List.of(supplier));

        when(supplierMapper.toResponse(supplier))
                .thenReturn(response);

        List<SupplierResponse> result =
                supplierService.search("Tech");

        assertEquals(1, result.size());
        assertEquals("Tech Distribution", result.get(0).name());
    }

    @Test
    void shouldRejectArchiveWhenSupplierHasActiveProducts() {

        when(supplierRepository.findById(1L))
                .thenReturn(Optional.of(supplier));

        when(productRepository
                .existsBySupplier_IdAndActiveTrue(1L))
                .thenReturn(true);

        assertThrows(
                BusinessException.class,
                () -> supplierService.archive(1L)
        );

        assertTrue(supplier.isActive());

        verify(supplierRepository, never())
                .save(any(Supplier.class));
    }
}
