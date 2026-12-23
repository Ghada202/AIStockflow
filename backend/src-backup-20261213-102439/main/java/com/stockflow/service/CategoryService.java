package org.example.stock.service;

import org.example.stock.dto.category.CategoryRequest;
import org.example.stock.dto.category.CategoryResponse;
import org.example.stock.entity.Category;
import org.example.stock.exception.BusinessException;
import org.example.stock.exception.DuplicateResourceException;
import org.example.stock.exception.ResourceNotFoundException;
import org.example.stock.mapper.CategoryMapper;
import org.example.stock.repository.CategoryRepository;
import org.example.stock.repository.ProductRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CategoryService {

    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;
    private final CategoryMapper categoryMapper;

    // Create category
    @Transactional
    public CategoryResponse create(CategoryRequest request) {

        String name = request.name().trim();

        if (categoryRepository.existsByNameIgnoreCase(name)) {
            throw new DuplicateResourceException(
                    "Category already exists: " + name
            );
        }

        Category category = categoryMapper.toEntity(request);

        category.setName(name);
        category.setActive(true);

        Category savedCategory =
                categoryRepository.save(category);

        return categoryMapper.toResponse(savedCategory);
    }

    // Get all categories
    public List<CategoryResponse> getAll() {

        return categoryRepository.findAll()
                .stream()
                .map(categoryMapper::toResponse)
                .toList();
    }

    // Get active categories
    public List<CategoryResponse> getActiveCategories() {

        return categoryRepository.findByActiveTrue()
                .stream()
                .map(categoryMapper::toResponse)
                .toList();
    }

    // Get category by ID
    public CategoryResponse getById(Long id) {

        return categoryMapper.toResponse(findCategory(id));
    }

    // Update category
    @Transactional
    public CategoryResponse update(
            Long id,
            CategoryRequest request) {

        Category category = findCategory(id);

        if (!category.isActive()) {
            throw new BusinessException(
                    "Cannot update an archived category"
            );
        }

        String name = request.name().trim();

        if (categoryRepository.existsByNameIgnoreCaseAndIdNot(
                name, id)) {

            throw new DuplicateResourceException(
                    "Category already exists: " + name
            );
        }

        categoryMapper.updateEntity(category, request);

        category.setName(name);

        Category updatedCategory =
                categoryRepository.save(category);

        return categoryMapper.toResponse(updatedCategory);
    }

    // Archive category
    @Transactional
    public void archive(Long id) {

        Category category = findCategory(id);

        if (!category.isActive()) {
            return;
        }

        if (productRepository.existsByCategory_IdAndActiveTrue(id)) {

            throw new BusinessException(
                    "Cannot archive a category containing active products"
            );
        }

        category.setActive(false);

        categoryRepository.save(category);
    }

    // Restore archived category
    @Transactional
    public CategoryResponse restore(Long id) {

        Category category = findCategory(id);

        category.setActive(true);

        return categoryMapper.toResponse(
                categoryRepository.save(category)
        );
    }

    // Count active categories
    public long countActiveCategories() {

        return categoryRepository.countByActiveTrue();
    }

    // Internal helper method
    private Category findCategory(Long id) {

        return categoryRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Category not found with ID: " + id
                        )
                );
    }
}