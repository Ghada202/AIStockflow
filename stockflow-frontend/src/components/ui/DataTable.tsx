import type {
    ReactNode,
    Key,
} from "react";

import {
    Inbox,
    LoaderCircle,
} from "lucide-react";

import { cn } from "../../lib/utils";

export interface DataTableColumn<T> {
    key: string;
    header: ReactNode;
    render: (row: T) => ReactNode;
    align?: "left" | "center" | "right";
    width?: string | number;
    className?: string;
}

export interface DataTableProps<T> {
    columns: DataTableColumn<T>[];
    data: T[];
    rowKey: (row: T) => Key;
    loading?: boolean;
    emptyTitle?: string;
    emptyDescription?: string;
    emptyAction?: ReactNode;
    onRowClick?: (row: T) => void;
    className?: string;
    ariaLabel?: string;
}

export default function DataTable<T>({
                                         columns,
                                         data,
                                         rowKey,
                                         loading = false,
                                         emptyTitle = "No records found",
                                         emptyDescription = "There is no data to display.",
                                         emptyAction,
                                         onRowClick,
                                         className,
                                         ariaLabel = "Data table",
                                     }: DataTableProps<T>) {
    const columnCount = Math.max(columns.length, 1);

    return (
        <div
            className={cn(
                "sf-table-container",
                className
            )}
        >
            <div className="sf-table-scroll">
                <table
                    className="sf-table"
                    aria-label={ariaLabel}
                    aria-busy={loading}
                >
                    <thead>
                    <tr>
                        {columns.map((column) => (
                            <th
                                key={column.key}
                                scope="col"
                                style={{
                                    width: column.width,
                                    textAlign:
                                        column.align ?? "left",
                                }}
                                className={column.className}
                            >
                                {column.header}
                            </th>
                        ))}
                    </tr>
                    </thead>

                    <tbody>
                    {loading ? (
                        <tr>
                            <td colSpan={columnCount}>
                                <div
                                    className="sf-table-state"
                                    role="status"
                                >
                                    <LoaderCircle
                                        size={28}
                                        className="sf-spin"
                                    />

                                    <span>Loading data...</span>
                                </div>
                            </td>
                        </tr>
                    ) : data.length === 0 ? (
                        <tr>
                            <td colSpan={columnCount}>
                                <div className="sf-table-state">
                                    <Inbox size={36} />

                                    <strong>
                                        {emptyTitle}
                                    </strong>

                                    <span>
                                            {emptyDescription}
                                        </span>

                                    {emptyAction}
                                </div>
                            </td>
                        </tr>
                    ) : (
                        data.map((row) => (
                            <tr
                                key={rowKey(row)}
                                className={cn(
                                    onRowClick &&
                                    "sf-table-row-clickable"
                                )}
                                onClick={
                                    onRowClick
                                        ? () => onRowClick(row)
                                        : undefined
                                }
                            >
                                {columns.map((column) => (
                                    <td
                                        key={column.key}
                                        style={{
                                            textAlign:
                                                column.align ??
                                                "left",
                                        }}
                                        className={
                                            column.className
                                        }
                                    >
                                        {column.render(row)}
                                    </td>
                                ))}
                            </tr>
                        ))
                    )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}