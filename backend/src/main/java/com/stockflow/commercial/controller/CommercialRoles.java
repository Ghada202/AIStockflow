package com.stockflow.commercial.controller;

/** Method-security expressions. Service-level authorization is also required. */
final class CommercialRoles {
    static final String ALL = "hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')";
    static final String MANAGEMENT = "hasAnyRole('ADMIN', 'MANAGER')";
    static final String ADMIN = "hasRole('ADMIN')";
    private CommercialRoles() {}
}
