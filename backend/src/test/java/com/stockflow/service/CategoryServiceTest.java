
package com.stockflow.service;

import com.stockflow.dto.category.CategoryRequest;
import com.stockflow.dto.category.CategoryResponse;
import com.stockflow.entity.Category;
import com.stockflow.exception.BusinessException;
import com.stockflow.exception.DuplicateResourceException;
import com.stockflow.exception.ResourceNotFoundException;
import com.stockflow.mapper.CategoryMapper;
import com.stockflow.repository.CategoryRepository;
import com.stockflow.repository.ProductRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;
import java.time.Instant;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.mockito.ArgumentMatchers.*;

@ExtendWith(MockitoExtension.class)
class CategoryServiceTest {

    @Mock
    private CategoryRepository categoryRepository;

    @Mock
    private ProductRepository productRepository;

    @Mock
    private CategoryMapper categoryMapper;

    @InjectMocks
    private CategoryService categoryService;

    private Category category;
    private CategoryRequest request;
    private CategoryResponse response;

    @BeforeEach
    void setUp() {

        category = Category.builder()
                .id(1L)
                .name("Electronics")
                .description("Electronic products")
                .active(true)
                .build();

        request = new CategoryRequest(
                "Electronics",
                "Electronic products"
        );

        response = new CategoryResponse(
                1L,
                "Electronics",
                "Electronic products",
                true,
                Instant.now(),
                Instant.now()
        );
    }

    @Test
    void shouldCreateCategorySuccessfully() {

        when(categoryRepository
                .existsByNameIgnoreCase("Electronics"))
                .thenReturn(false);

        when(categoryMapper.toEntity(request))
                .thenReturn(category);

        when(categoryRepository.save(any(Category.class)))
                .thenReturn(category);

        when(categoryMapper.toResponse(category))
                .thenReturn(response);

        CategoryResponse result =
                categoryService.create(request);

        assertNotNull(result);
        assertEquals("Electronics", result.name());
        assertTrue(result.active());

        verify(categoryRepository).save(any(Category.class));
    }

    @Test
    void shouldRejectDuplicateCategory() {

        when(categoryRepository
                .existsByNameIgnoreCase("Electronics"))
                .thenReturn(true);

        assertThrows(
                DuplicateResourceException.class,
                () -> categoryService.create(request)
        );

        verify(categoryRepository, never())
                .save(any(Category.class));
    }

    @Test
    void shouldReturnCategoryById() {

        when(categoryRepository.findById(1L))
                .thenReturn(Optional.of(category));

        when(categoryMapper.toResponse(category))
                .thenReturn(response);

        CategoryResponse result =
                categoryService.getById(1L);

        assertEquals(1L, result.id());
        assertEquals("Electronics", result.name());
    }

    @Test
    void shouldThrowWhenCategoryNotFound() {

        when(categoryRepository.findById(99L))
                .thenReturn(Optional.empty());

        assertThrows(
                ResourceNotFoundException.class,
                () -> categoryService.getById(99L)
        );
    }

    @Test
    void shouldReturnAllCategories() {

        when(categoryRepository.findAll())
                .thenReturn(List.of(category));

        when(categoryMapper.toResponse(category))
                .thenReturn(response);

        List<CategoryResponse> result =
                categoryService.getAll();

        assertEquals(1, result.size());
        assertEquals("Electronics", result.get(0).name());
    }

    @Test
    void shouldRejectArchiveWhenCategoryHasActiveProducts() {

        when(categoryRepository.findById(1L))
                .thenReturn(Optional.of(category));

        when(productRepository
                .existsByCategory_IdAndActiveTrue(1L))
                .thenReturn(true);

        assertThrows(
                BusinessException.class,
                () -> categoryService.archive(1L)
        );

        assertTrue(category.isActive());

        verify(categoryRepository, never())
                .save(any(Category.class));
    }
}
