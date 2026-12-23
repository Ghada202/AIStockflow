package com.stockflow.commercial.mapper;

import com.stockflow.commercial.dto.CustomerRequest;
import com.stockflow.commercial.dto.CustomerResponse;
import com.stockflow.commercial.dto.CustomerSummaryResponse;
import com.stockflow.commercial.entity.Customer;
import org.springframework.stereotype.Component;
import java.time.Instant;
import java.util.Objects;

@Component
public class CustomerMapper {

    public Customer toEntity(CustomerRequest request, Instant now) {
        Customer customer = new Customer();
        customer.setActive(true);
        customer.setCreatedAt(Objects.requireNonNull(now));
        updateEntity(customer, request, now);
        return customer;
    }

    /** Does not modify id, active, or createdAt. */
    public void updateEntity(Customer customer, CustomerRequest request, Instant now) {
        customer.setCode(MappingSupport.required(request.code(), "code"));
        customer.setName(MappingSupport.required(request.name(), "name"));
        customer.setTaxNumber(MappingSupport.optional(request.taxNumber()));
        customer.setEmail(MappingSupport.optional(request.email()));
        customer.setPhone(MappingSupport.optional(request.phone()));
        customer.setAddress(MappingSupport.optional(request.address()));
        customer.setUpdatedAt(Objects.requireNonNull(now));
    }

    public CustomerResponse toResponse(Customer customer) {
        return new CustomerResponse(customer.getId(), customer.getCode(), customer.getName(),
                customer.getTaxNumber(), customer.getEmail(), customer.getPhone(), customer.getAddress(),
                customer.getActive(), customer.getCreatedAt(), customer.getUpdatedAt());
    }

    public CustomerSummaryResponse toSummaryResponse(Customer customer) {
        return new CustomerSummaryResponse(customer.getId(), customer.getCode(), customer.getName(), customer.getActive());
    }

    public CustomerSummaryResponse toEmployeeResponse(Customer customer) {
        return toSummaryResponse(customer);
    }
}
