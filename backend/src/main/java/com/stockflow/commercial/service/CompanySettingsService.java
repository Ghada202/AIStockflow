package com.stockflow.commercial.service;

import com.stockflow.commercial.dto.CompanySettingsRequest;
import com.stockflow.commercial.dto.CompanySettingsResponse;
import com.stockflow.commercial.entity.CompanySettings;
import com.stockflow.commercial.mapper.CompanySettingsMapper;
import com.stockflow.commercial.repository.CompanySettingsRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;

@Service
@RequiredArgsConstructor
@Validated
@Transactional(readOnly = true, isolation = org.springframework.transaction.annotation.Isolation.REPEATABLE_READ)
public class CompanySettingsService {
    private final CompanySettingsRepository repository;
    private final CompanySettingsMapper mapper;
    private final CommercialData data;
    private final CommercialAccess access;
    private final JdbcTemplate jdbc;

    public CompanySettingsResponse get() {
        access.management();
        return mapper.toResponse(data.find(CompanySettings.class, 1L));
    }

    @Transactional
    public CompanySettingsResponse update(@Valid @NotNull CompanySettingsRequest request) {
        access.admin();
        // Serializes singleton creation even when row id=1 does not exist yet.
        jdbc.queryForObject("select 1 from pg_advisory_xact_lock(731617001)", Integer.class);
        CompanySettings settings = repository.findById(1L).orElse(null);
        if (settings == null) settings = mapper.toEntity(request);
        else { settings = data.lock(CompanySettings.class, 1L); mapper.updateEntity(settings, request); }
        return mapper.toResponse(repository.saveAndFlush(settings));
    }
}


