package com.stockflow.ai.repository;

import com.stockflow.ai.dto.ForecastContracts.*;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

/** Read-only projections of the existing V1, V6, V7 and V19 PostgreSQL migrations. */
@Repository
public class ForecastReadRepository {
    private final NamedParameterJdbcTemplate jdbc;

    public ForecastReadRepository(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Optional<WarehouseRef> warehouse(long warehouseId) {
        return jdbc.query("""
                SELECT id, code, name
                FROM public.warehouses
                WHERE id = :warehouseId AND active = TRUE
                """, new MapSqlParameterSource("warehouseId", warehouseId),
                (rs, n) -> new WarehouseRef(rs.getLong("id"), rs.getString("code"), rs.getString("name")))
                .stream().findFirst();
    }

    public List<StockRow> stocks(long warehouseId, Long productId, int limit) {
        var args = new MapSqlParameterSource("warehouseId", warehouseId).addValue("limit", limit);
        String sql = """
                SELECT p.id AS product_id, p.sku, p.name, ws.quantity, ws.min_stock
                FROM public.warehouse_stocks ws
                JOIN public.products p ON p.id = ws.product_id
                WHERE ws.warehouse_id = :warehouseId AND p.active = TRUE
                """;
        if (productId != null) {
            sql += " AND p.id = :productId";
            args.addValue("productId", productId);
        }
        return jdbc.query(sql + " ORDER BY p.id LIMIT :limit", args, (rs, n) ->
                new StockRow(rs.getLong("product_id"), rs.getString("sku"), rs.getString("name"),
                        rs.getObject("quantity", Integer.class), rs.getObject("min_stock", Integer.class)));
    }

    private MapSqlParameterSource scope(long warehouseId, List<Long> ids) {
        return new MapSqlParameterSource("warehouseId", warehouseId).addValue("productIds", ids);
    }

    private static final String SALES_SCOPE = """
            FROM public.sales_order_items i
            JOIN public.sales_orders o ON o.id = i.sales_order_id
            WHERE o.warehouse_id = :warehouseId
              AND o.status = 'CONFIRMED'
              AND i.product_id IN (:productIds)
            """;

    public boolean hasInvalidConfirmedHistory(long warehouseId, List<Long> ids, OffsetDateTime snapshotTime) {
        if (ids.isEmpty()) return false;
        String sql = "SELECT EXISTS (SELECT 1 " + SALES_SCOPE + """
                AND (o.confirmed_at IS NULL OR o.confirmed_at > :snapshotTime
                     OR i.quantity IS NULL OR i.quantity <= 0))
                """;
        return Boolean.TRUE.equals(jdbc.queryForObject(sql, scope(warehouseId, ids)
                .addValue("snapshotTime", snapshotTime), Boolean.class));
    }

    public List<FirstSale> firstSales(long warehouseId, List<Long> ids, OffsetDateTime snapshotTime) {
        if (ids.isEmpty()) return List.of();
        String sql = """
                SELECT i.product_id,
                       CAST(MIN(o.confirmed_at) AT TIME ZONE 'Africa/Tunis' AS date) AS first_sale_date
                """ + SALES_SCOPE + """
                AND o.confirmed_at <= :snapshotTime
                GROUP BY i.product_id
                """;
        return jdbc.query(sql, scope(warehouseId, ids).addValue("snapshotTime", snapshotTime),
                (rs, n) -> new FirstSale(rs.getLong("product_id"),
                        rs.getObject("first_sale_date", LocalDate.class).toString()));
    }

    public List<SalesDay> dailySales(long warehouseId, List<Long> ids,
            OffsetDateTime historyStart, OffsetDateTime todayStart) {
        if (ids.isEmpty()) return List.of();
        String sql = """
                SELECT i.product_id,
                       CAST(o.confirmed_at AT TIME ZONE 'Africa/Tunis' AS date) AS sale_date,
                       SUM(i.quantity) AS total_quantity
                """ + SALES_SCOPE + """
                AND o.confirmed_at >= :historyStart
                AND o.confirmed_at < :todayStart
                GROUP BY i.product_id, sale_date
                ORDER BY i.product_id, sale_date
                """;
        return jdbc.query(sql, scope(warehouseId, ids)
                .addValue("historyStart", historyStart).addValue("todayStart", todayStart),
                (rs, n) -> new SalesDay(rs.getLong("product_id"),
                        rs.getObject("sale_date", LocalDate.class).toString(), rs.getLong("total_quantity")));
    }
}
