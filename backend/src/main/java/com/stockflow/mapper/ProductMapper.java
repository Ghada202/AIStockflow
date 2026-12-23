
package com.stockflow.mapper;

import com.stockflow.dto.product.ProductRequest;
import com.stockflow.dto.product.ProductResponse;
import com.stockflow.entity.Product;
import com.stockflow.entity.Category;
import com.stockflow.entity.Supplier;

import org.springframework.stereotype.Component;

import java.math.BigDecimal;

@Component
public class ProductMapper {

    public ProductResponse toResponse(Product product) {

        Supplier supplier = product.getSupplier();

        return new ProductResponse(
                product.getId(),
                product.getSku(),
                product.getName(),
                product.getDescription(),
                product.getPurchasePrice(),
                product.getSellingPrice(),
                product.getQuantity(),
                product.getMinStock(),
                product.getCategory().getId(),
                product.getCategory().getName(),
                supplier != null ? supplier.getId() : null,
                supplier != null ? supplier.getName() : null,
                product.getBarcode(),
                product.getImageUrl(),
                calculateStockValue(product),
                calculateStockStatus(product),
                product.isActive(),
                product.getCreatedAt(),
                product.getUpdatedAt()
        );
    }

    public Product toEntity(
            ProductRequest request,
            Category category,
            Supplier supplier) {

        return Product.builder()
                .sku(request.sku())
                .name(request.name())
                .description(request.description())
                .purchasePrice(request.purchasePrice())
                .sellingPrice(request.sellingPrice())
                .quantity(0)
                .minStock(request.minStock())
                .category(category)
                .supplier(supplier)
                .barcode(request.barcode())
                .imageUrl(request.imageUrl())
                .active(true)
                .build();
    }

    public void updateEntity(
            Product product,
            ProductRequest request,
            Category category,
            Supplier supplier) {

        product.setSku(request.sku());
        product.setName(request.name());
        product.setDescription(request.description());
        product.setPurchasePrice(request.purchasePrice());
        product.setSellingPrice(request.sellingPrice());
        product.setMinStock(request.minStock());
        product.setCategory(category);
        product.setSupplier(supplier);
        product.setBarcode(request.barcode());
        product.setImageUrl(request.imageUrl());
    }

    private BigDecimal calculateStockValue(Product product) {

        return product.getPurchasePrice()
                .multiply(
                        BigDecimal.valueOf(product.getQuantity())
                );
    }

    private String calculateStockStatus(Product product) {

        if (!product.isActive()) {
            return "ARCHIVED";
        }

        if (product.getQuantity() == 0) {
            return "OUT_OF_STOCK";
        }

        if (product.getQuantity() <= product.getMinStock()) {
            return "LOW_STOCK";
        }

        return "IN_STOCK";
    }
}
