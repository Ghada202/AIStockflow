package com.stockflow.dto.dashboard;

public record TransferStatsResponse(

        Long totalTransfers,
        Long pendingTransfers,
        Long completedTransfers,
        Long cancelledTransfers,
        Long todayCompletedTransfers

) {
}