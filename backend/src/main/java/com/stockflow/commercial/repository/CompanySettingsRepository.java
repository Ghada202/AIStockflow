package com.stockflow.commercial.repository;

import com.stockflow.commercial.entity.CompanySettings;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface CompanySettingsRepository
        extends JpaRepository<CompanySettings, Long> {

    default Optional<CompanySettings> findSettings() {
        return findById(1L);
    }

    default boolean settingsExist() {
        return existsById(1L);
    }
}