CREATE FUNCTION prevent_movement_changes()
    RETURNS TRIGGER
    LANGUAGE plpgsql
AS $$
BEGIN
    RAISE EXCEPTION
        'Stock movements cannot be modified or deleted';
END;
$$;

CREATE TRIGGER trg_protect_stock_movements
    BEFORE UPDATE OR DELETE
    ON stock_movements
    FOR EACH ROW
EXECUTE FUNCTION prevent_movement_changes();