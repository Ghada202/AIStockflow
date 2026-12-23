package com.stockflow.commercial.mapper;

import com.stockflow.commercial.dto.PageRequest;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Sort;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;

class PaginationMapperTest {
    private final PaginationMapper mapper = new PaginationMapper();

    @Test void preservesPageMetadataAndMapsContent() {
        var pageable = org.springframework.data.domain.PageRequest.of(1, 2, Sort.by("id"));
        var page = new PageImpl<>(List.of("a", "bb"), pageable, 5);
        var dto = mapper.toResponse(page, String::length);
        assertEquals(List.of(1, 2), dto.content());
        assertEquals(1, dto.number());
        assertEquals(2, dto.size());
        assertEquals(5L, dto.totalElements());
        assertEquals(3, dto.totalPages());
        assertFalse(dto.first());
        assertFalse(dto.last());
        assertFalse(dto.empty());
        assertThrows(UnsupportedOperationException.class, () -> dto.content().add(3));
    }

    @Test void mapsEmptyPage() {
        var dto = mapper.toResponse(Page.empty(org.springframework.data.domain.PageRequest.of(0, 10)));
        assertTrue(dto.empty());
        assertEquals(0, dto.totalPages());
        assertTrue(dto.first());
        assertTrue(dto.last());
    }

    @Test void pageRequestValidatesZeroBasedPageAndSize() {
        var sort = Sort.by("id");
        assertEquals(0, mapper.toPageable(new PageRequest(0, 20), sort).getPageNumber());
        assertThrows(IllegalArgumentException.class, () -> mapper.toPageable(new PageRequest(-1, 20), sort));
        assertThrows(IllegalArgumentException.class, () -> mapper.toPageable(new PageRequest(0, 101), sort));
    }
}
