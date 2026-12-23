package org.example.stock.mapper;

import org.example.stock.entity.Supplier;
import org.example.stock.dto.supplier.SupplierResponse;
import org.example.stock.dto.supplier.SupplierRequest;
import org.springframework.stereotype.Component;

@Component
public class SupplierMapper {
    public SupplierResponse toResponse(Supplier s) {
        return new SupplierResponse(
                s.getId(),
                s.getName(),
                s.getContactName(),
                s.getEmail(),
                s.getPhone(),
                s.getAddress(),
                s.getTaxNumber(),
                s.isActive(),
                s.getCreatedAt(),
                s.getUpdatedAt()
        );
    }

    public Supplier toEntity(SupplierRequest request) {
        Supplier entity = new Supplier();
        updateEntity(entity, request);
        return entity;
    }

    public void updateEntity(Supplier entity, SupplierRequest request) {
        entity.setName(request.name());
        entity.setContactName(request.contactName());
        entity.setEmail(request.email());
        entity.setPhone(request.phone());
        entity.setAddress(request.address());
        entity.setTaxNumber(request.taxNumber());
    }
}
