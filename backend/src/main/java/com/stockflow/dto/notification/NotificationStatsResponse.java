package com.stockflow.dto.notification;

public record NotificationStatsResponse(

        Long totalNotifications,

        Long unresolvedNotifications,

        Long resolvedNotifications,

        Long globalLowStock,

        Long globalOutOfStock,

        Long warehouseLowStock,

        Long warehouseOutOfStock,

        Long pendingTransferAlerts,

        Long completedTransferAlerts,

        Long cancelledTransferAlerts

) {
}