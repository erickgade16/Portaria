import {
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  CircularProgress,
} from "@mui/material";

export default function DataTable({
  columns,
  rows,
  loading = false,
  emptyMessage = "Nenhum registro encontrado.",
}) {
  return (
    <TableContainer
      component={Paper}
      elevation={0}
      sx={{
        border: "none",
        borderRadius: 0,
        overflowX: "auto",
      }}
    >
      <Table>
        <TableHead>
          <TableRow
            sx={{
              backgroundColor: "var(--c-soft)",
            }}
          >
            {columns.map((column) => (
              <TableCell
                key={column.field}
                sx={{
                  fontWeight: 700,
                  color: "var(--c-text)",
                }}
              >
                {column.label}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>

        <TableBody>
          {loading ? (
            <TableRow>
              <TableCell
                colSpan={columns.length}
                align="center"
                sx={{ py: 5 }}
              >
                <CircularProgress
                  size={28}
                  thickness={4}
                  sx={{
                    color: "#2563EB",
                  }}
                />
              </TableCell>
            </TableRow>
          ) : rows.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={columns.length}
                align="center"
                sx={{ py: 5 }}
              >
                <Typography color="text.secondary">
                  {emptyMessage}
                </Typography>
              </TableCell>
            </TableRow>
          ) : (
            rows.map((row, index) => (
              <TableRow
                key={row.id ?? index}
                hover
                sx={{
                  "&:last-child td": {
                    borderBottom: 0,
                  },
                }}
              >
                {columns.map((column) => (
                  <TableCell key={column.field}>
                    {column.render
                      ? column.render(row)
                      : row[column.field]}
                  </TableCell>
                ))}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
}