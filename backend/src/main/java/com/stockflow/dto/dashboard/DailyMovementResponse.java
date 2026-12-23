package com.stockflow.dto.dashboard;

import java.time.LocalDate;

public record DailyMovementResponse(

        LocalDate date,
        Long entries,
        Long exits,
        Long adjustments,
        Long transferredUnits

) {
}