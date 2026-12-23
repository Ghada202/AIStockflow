import {
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
} from "lucide-react";

import Button from "./Button";

export interface PaginationProps {
    page: number;
    size: number;
    totalElements: number;
    totalPages: number;
    onPageChange: (page: number) => void;
    onSizeChange?: (size: number) => void;
    pageSizeOptions?: number[];
    disabled?: boolean;
}

export default function Pagination({
                                       page,
                                       size,
                                       totalElements,
                                       totalPages,
                                       onPageChange,
                                       onSizeChange,
                                       pageSizeOptions = [10, 20, 50, 100],
                                       disabled = false,
                                   }: PaginationProps) {
    const first = page <= 0;

    const last =
        totalPages === 0 ||
        page >= totalPages - 1;

    const start =
        totalElements === 0
            ? 0
            : page * size + 1;

    const end = Math.min(
        (page + 1) * size,
        totalElements
    );

    return (
        <nav
            className="sf-pagination"
            aria-label="Pagination"
        >
            <div className="sf-pagination-info">
                Showing {start}–{end} of{" "}
                {totalElements} records
            </div>

            <div className="sf-pagination-controls">
                {onSizeChange && (
                    <label className="sf-page-size">
                        <span>Rows:</span>

                        <select
                            value={size}
                            disabled={disabled}
                            onChange={(event) =>
                                onSizeChange(
                                    Number(event.target.value)
                                )
                            }
                        >
                            {pageSizeOptions.map((option) => (
                                <option
                                    key={option}
                                    value={option}
                                >
                                    {option}
                                </option>
                            ))}
                        </select>
                    </label>
                )}

                <Button
                    variant="outline"
                    size="sm"
                    aria-label="First page"
                    disabled={disabled || first}
                    onClick={() => onPageChange(0)}
                >
                    <ChevronsLeft size={17} />
                </Button>

                <Button
                    variant="outline"
                    size="sm"
                    aria-label="Previous page"
                    disabled={disabled || first}
                    onClick={() =>
                        onPageChange(page - 1)
                    }
                >
                    <ChevronLeft size={17} />
                </Button>

                <span
                    className="sf-pagination-current"
                    aria-live="polite"
                >
                    {totalPages === 0 ? 0 : page + 1}
                    {" / "}
                    {totalPages}
                </span>

                <Button
                    variant="outline"
                    size="sm"
                    aria-label="Next page"
                    disabled={disabled || last}
                    onClick={() =>
                        onPageChange(page + 1)
                    }
                >
                    <ChevronRight size={17} />
                </Button>

                <Button
                    variant="outline"
                    size="sm"
                    aria-label="Last page"
                    disabled={disabled || last}
                    onClick={() =>
                        onPageChange(totalPages - 1)
                    }
                >
                    <ChevronsRight size={17} />
                </Button>
            </div>
        </nav>
    );
}