package org.example.stock.mapper;

import org.example.stock.entity.Category;
import org.example.stock.dto.category.CategoryResponse;
import org.example.stock.dto.category.CategoryRequest;
import org.springframework.stereotype.Component;

@Component
public class CategoryMapper {
    public CategoryResponse toResponse(Category c) {
        return new CategoryResponse(
                c.getId(),
                c.getName(),
                c.getDescription(),
                c.isActive(),
                c.getCreatedAt(),
                c.getUpdatedAt()
        );
    }

    public Category toEntity(CategoryRequest request) {
        Category entity = new Category();
        updateEntity(entity, request);
        return entity;
    }

    public void updateEntity(Category entity, CategoryRequest request) {
        entity.setName(request.name());
        entity.setDescription(request.description());
    }
}
