package com.stockflow.commercial.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "company_settings")
@Getter
@Setter
@NoArgsConstructor
public class CompanySettings {
    @Id
    private Long id;

    @Column(name = "legal_name", nullable = false, length = 200)
    private String legalName;

    @Column(name = "tax_number", nullable = false, length = 50)
    private String taxNumber;

    @Column(name = "address", nullable = false, length = 255)
    private String address;

    @Column(name = "email", nullable = true, length = 150)
    private String email;

    @Column(name = "phone", nullable = true, length = 30)
    private String phone;

    @Column(name = "currency", nullable = false, length = 3)
    private String currency;
}