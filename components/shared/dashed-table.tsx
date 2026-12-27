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
} from "@/utils/styles"

interface DashedTableProps {
  columns: readonly string[]
  /** One array of cells per row, in column order. The first cell names the row. */
  rows: readonly (readonly string[])[]
  highlightColumn?: number
  highlightRow?: number
}

export const DashedTable = ({
  columns,
  rows,
  highlightColumn,
  highlightRow,
}: DashedTableProps) => (
  <Table className={dashedTable}>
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
        <TableRow key={cells[0]} className={dashedTableRow}>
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
