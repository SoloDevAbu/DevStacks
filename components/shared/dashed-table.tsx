import type { ReactNode } from "react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { cn } from "@/lib/utils"
import {
  dashedTable,
  dashedTableCell,
  dashedTableHead,
  dashedTableHighlight,
  dashedTableRow,
  dashedTableWide,
} from "@/utils/styles"

interface DashedTableProps {
  columns: readonly string[]
  /** One array of cells per row, in column order. The first cell names the row. */
  rows: readonly (readonly ReactNode[])[]
  highlightColumn?: number
  highlightRow?: number
  /** For six or more columns: scrolls sideways sooner instead of squeezing the text. */
  wide?: boolean
}

export const DashedTable = ({
  columns,
  rows,
  highlightColumn,
  highlightRow,
  wide = false,
}: DashedTableProps) => (
  <Table className={cn(dashedTable, wide && dashedTableWide)}>
    <TableHeader>
      <TableRow className={dashedTableRow}>
        {columns.map((column) => (
          <TableHead key={column} className={dashedTableHead}>
            {column}
          </TableHead>
        ))}
      </TableRow>
    </TableHeader>
    <TableBody>
      {rows.map((cells, rowIndex) => (
        <TableRow key={rowIndex} className={dashedTableRow}>
          {cells.map((cell, columnIndex) => (
            <TableCell
              key={columns[columnIndex]}
              className={cn(
                dashedTableCell,
                (rowIndex === highlightRow ||
                  columnIndex === highlightColumn) &&
                  dashedTableHighlight,
                columnIndex === 0 && "font-semibold text-slate-900"
              )}
            >
              {cell}
            </TableCell>
          ))}
        </TableRow>
      ))}
    </TableBody>
  </Table>
)
