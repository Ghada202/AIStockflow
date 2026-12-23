package com.stockflow.commercial.service;

import com.stockflow.commercial.dto.*;
import com.stockflow.commercial.entity.Customer;
import com.stockflow.commercial.mapper.CustomerMapper;
import com.stockflow.commercial.mapper.PaginationMapper;
import com.stockflow.commercial.repository.CustomerRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Validated
@Transactional(readOnly = true, isolation = org.springframework.transaction.annotation.Isolation.REPEATABLE_READ)
public class CustomerService {
    private final CustomerRepository repository;
    private final CustomerMapper mapper;
    private final CommercialData data;
    private final CommercialAccess access;
    private final PaginationMapper pagination;

    @Transactional
    public CustomerResponse create(@Valid @NotNull CustomerRequest request) {
        access.management();
        CustomerRequest normalized = normalize(request);
        CommercialRules.require(!data.customerCodeExists(normalized.code(), null), "Customer code already exists");
        return mapper.toResponse(repository.saveAndFlush(mapper.toEntity(normalized, Instant.now())));
    }

    @Transactional
    public CustomerResponse update(@NotNull @Positive Long id, @Valid @NotNull CustomerRequest request) {
        access.management();
        Customer customer = data.lock(Customer.class, id);
        CustomerRequest normalized = normalize(request);
        CommercialRules.require(!data.customerCodeExists(normalized.code(), id), "Customer code already exists");
        mapper.updateEntity(customer, normalized, Instant.now());
        return mapper.toResponse(repository.saveAndFlush(customer));
    }

    @Transactional
    public CustomerResponse archive(@NotNull @Positive Long id) {
        access.management();
        Customer customer = data.lock(Customer.class, id);
        customer.setActive(false);
        customer.setUpdatedAt(Instant.now());
        return mapper.toResponse(customer);
    }

    @Transactional
    public CustomerResponse restore(@NotNull @Positive Long id) {
        access.management();
        Customer customer = data.lock(Customer.class, id);
        customer.setActive(true);
        customer.setUpdatedAt(Instant.now());
        return mapper.toResponse(customer);
    }

    public CustomerResponse getById(@NotNull @Positive Long id) {
        access.management();
        return mapper.toResponse(data.find(Customer.class, id));
    }

    public CustomerSummaryResponse getSummary(@NotNull @Positive Long id) {
        access.actor();
        return mapper.toEmployeeResponse(data.find(Customer.class, id));
    }

    public PageResponse<CustomerResponse> search(String keyword, Boolean active, @Valid @NotNull PageRequest page) {
        access.management();
        return pagination.toResponse(searchPage(keyword, active, page), mapper::toResponse);
    }

    public PageResponse<CustomerSummaryResponse> searchActive(String keyword, @Valid @NotNull PageRequest page) {
        access.actor();
        return pagination.toResponse(searchPage(keyword, true, page), mapper::toEmployeeResponse);
    }

    private org.springframework.data.domain.Page<Customer> searchPage(String keyword, Boolean active, PageRequest page) {
        Map<String, Object> params = new HashMap<>();
        String where = "";
        String pattern = CommercialRules.keyword(keyword);
        if (pattern != null) {
            where += " and (lower(e.name) like :keyword escape '!' or lower(e.code) like :keyword escape '!')";
            params.put("keyword", pattern);
        }
        if (active != null) { where += " and e.active=:active"; params.put("active", active); }
        return data.page(Customer.class, where, params, page);
    }

    private CustomerRequest normalize(CustomerRequest request) {
        return new CustomerRequest(CommercialRules.code(request.code()), request.name(), request.taxNumber(),
                request.email(), request.phone(), request.address());
    }
}
