package com.stockflow.commercial.mapper;

import com.stockflow.commercial.dto.PageResponse;
import org.springframework.data.domain.Page;
import org.springframework.stereotype.Component;
import java.util.List;
import java.util.function.Function;

@Component
public class PaginationMapper {

    public <T, R> PageResponse<R> toResponse(Page<T> page, Function<? super T, ? extends R> mapper) {
        Page<R> mapped = page.map(mapper);
        return toResponse(mapped);
    }

    public <T> PageResponse<T> toResponse(Page<T> page) {
        return new PageResponse<>(List.copyOf(page.getContent()), page.getNumber(), page.getSize(),
                page.getTotalElements(), page.getTotalPages(), page.isFirst(), page.isLast(), page.isEmpty());
    }

    /** Pageable validation normally occurs via Jakarta validation before this adapter. */
    public org.springframework.data.domain.PageRequest toPageable(
            com.stockflow.commercial.dto.PageRequest request, org.springframework.data.domain.Sort sort) {
        if (request.page() < 0 || request.size() < 1 || request.size() > 100) {
            throw new IllegalArgumentException("Page must be >= 0; size must be 1..100");
        }
        return org.springframework.data.domain.PageRequest.of(request.page(), request.size(), sort);
    }
}