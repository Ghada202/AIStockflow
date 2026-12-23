package org.example.stock.mapper;

import org.example.stock.entity.Product;
import org.example.stock.dto.product.ProductResponse;
import org.example.stock.dto.product.ProductRequest;
import org.example.stock.entity.Category;
import org.example.stock.entity.Supplier;
import org.springframework.stereotype.Component;

@Component
public class ProductMapper {
    public ProductResponse toResponse(Product p) {
        return new ProductResponse(
                p.getId(),
                p.getSku(),
                p.getName(),
                p.getDescription(),
                p.getPurchasePrice(),
                p.getSellingPrice(),
                p.getQuantity(),
                p.getMinStock(),
                p.getCategory().getId(),
                p.getCategory().getName(),
                p.getSupplier() == null ? null : p.getSupplier().getId(),
                p.getSupplier() == null ? null : p.getSupplier().getName(),
                p.getBarcode(),
                p.getImageUrl(),
                p.isActive(),
                p.getPurchasePrice().multiply(java.math.BigDecimal.valueOf(p.getQuantity())),
                stockStatus(p),
                p.getCreatedAt(),
                p.getUpdatedAt()
        );
    }

    public Product toEntity(ProductRequest request, Category category, Supplier supplier) {
        Product entity = new Product();
        updateEntity(entity, request, category, supplier);
        return entity;
    }

    public void updateEntity(Product entity, ProductRequest request, Category category, Supplier supplier) {
        entity.setSku(request.sku());
        entity.setName(request.name());
        entity.setDescription(request.description());
        entity.setPurchasePrice(request.purchasePrice());
        entity.setSellingPrice(request.sellingPrice());
        entity.setMinStock(request.minStock());
        entity.setBarcode(request.barcode());
        entity.setImageUrl(request.imageUrl());
        entity.setCategory(category);
        entity.setSupplier(supplier);
    }

    private String stockStatus(Product p) {
        if (!p.isActive()) return "ARCHIVED";
        if (p.getQuantity() == 0) return "OUT_OF_STOCK";
        if (p.getQuantity() <= p.getMinStock()) return "LOW_STOCK";
        return "IN_STOCK";
    }
}
