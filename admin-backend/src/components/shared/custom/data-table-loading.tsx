// src/components/ui/data-table-loading.tsx
import { Skeleton } from '@/components/ui/skeleton';
import { TableCell, TableRow } from '@/components/ui/table';

interface DataTableLoadingProps {
    columnCount: number;
    rowCount?: number;
}

export function DataTableLoading({
    columnCount,
    rowCount = 10,
}: DataTableLoadingProps) {
    return (
        <>
            {Array.from({ length: rowCount }).map((_, rowIndex) => (
                <TableRow key={rowIndex}>
                    {Array.from({ length: columnCount }).map((_, cellIndex) => (
                        <TableCell key={cellIndex}>
                            <Skeleton className="h-4 w-full" />
                        </TableCell>
                    ))}
                </TableRow>
            ))}
        </>
    );
}