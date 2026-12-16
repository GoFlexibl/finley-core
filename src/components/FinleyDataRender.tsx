import React, { useState, useMemo, useEffect } from 'react';
import {
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableSortLabel,
  TablePagination,
  Typography,
  Collapse,
  Button,
  Paper,
} from '@mui/material';
import { ExpandMore, ExpandLess, Code, FileDownloadOutlined, OpenInFull, CloseFullscreen } from '@mui/icons-material';
import { FULL_TABLE_CLASS } from './finleyReportPanel';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { asNumber, formatCompact, formatCell, formatKpiValue, isIdColumn, isYearColumn, prettyLabel } from '../format';
import type {
  FinleyResponseType,
  FinleyData,
  FinleyKpiData,
  FinleyTableData,
  FinleyCartesianChartData,
  FinleyChartSeries,
  FinleyPieChartData,
} from '../types';
import { resolveChartTheme, type FinleyChartTheme } from './chartTheme';

/** The structured payload a card carries — passed to `renderActions` (e.g. Pin to Home). */
export interface FinleyCard {
  responseType: FinleyResponseType;
  data: FinleyData;
  sql?: string | null;
}

export interface FinleyDataRenderProps {
  responseType?: FinleyResponseType;
  data?: FinleyData;
  sql?: string | null;
  /** Per-app chart theming. Unset fields fall back to the default (admin) look. */
  chartTheme?: Partial<FinleyChartTheme>;
  /** Enable clickable column sorting on tables (admin). Default off. */
  enableSort?: boolean;
  /** Render app-specific actions under the card (e.g. admin's Pin to Home). */
  renderActions?: (card: FinleyCard) => React.ReactNode;
  /** Show the "View query" (raw SQL) disclosure. Default on for the admin portal;
   * the partner app passes false so end users never see the generated SQL. */
  showQuery?: boolean;
  /** Open a table answer in the large view (finleyReportPanel: the app's side
   * panel grown across the window). Without this, no Open button is drawn. */
  onOpen?: (card: FinleyCard) => void;
  /** This table answer is the one the large view shows: every row, a page at a time. */
  full?: boolean;
  /** Back from the large view to the side panel; drawn only when `full`. */
  onBack?: () => void;
}

/**
 * A recharts `<Tooltip>` honoring the theme's custom content when provided.
 *
 * Cartesian charts key their x axis on the row index rather than on the label
 * (see `toCartesianRows`), so the tooltip's `label` arrives as that index and
 * has to be mapped back to the category text — via `labelFormatter`, which
 * recharts passes on to custom content too. Pie charts pass no labels and keep
 * recharts' own label.
 */
const ThemedTooltip: React.FC<{ theme: FinleyChartTheme; labels?: string[] }> = ({ theme, labels }) => {
  const labelFormatter = labels ? (value: unknown) => labels[Number(value)] ?? '' : undefined;
  return theme.renderTooltip ? (
    <Tooltip
      cursor={theme.cursor as object | undefined}
      labelFormatter={labelFormatter}
      content={theme.renderTooltip((v) => formatCell(v))}
    />
  ) : (
    <Tooltip formatter={(v) => formatCell(v)} labelFormatter={labelFormatter} />
  );
};

// --- KPI -------------------------------------------------------------------

const KpiCard: React.FC<{ data: FinleyKpiData }> = ({ data }) => (
  <Paper
    elevation={0}
    sx={{
      p: 2,
      borderRadius: 2,
      border: '1px solid',
      borderColor: 'divider',
      background: 'linear-gradient(135deg, rgba(99,102,241,0.06) 0%, rgba(139,92,246,0.06) 100%)',
    }}
  >
    <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, letterSpacing: 0.3 }}>
      {data.label ? prettyLabel(data.label) : 'Result'}
    </Typography>
    <Typography variant="h4" sx={{ fontWeight: 700, color: 'text.primary', mt: 0.5 }}>
      {formatKpiValue(data.value, data.label)}
    </Typography>
  </Paper>
);

// --- Table -----------------------------------------------------------------

/** RFC-4180 CSV cell escaping. Exports RAW values (unformatted) so the file is
 * machine-usable in Excel/Sheets — no thousands separators, %, or em-dashes.
 * For identifier columns, long numeric IDs (12+ digits) are wrapped in the Excel
 * text guard ="…" so a 16-digit MID does not open as 3.94891E+15 (or lose its
 * last digits) — the exact scientific-notation problem IDs hit on export. */
const csvCell = (v: unknown, column?: string): string => {
  if (v == null) return '';
  const s = String(v);
  if (column && isIdColumn(column) && /^\d{12,}$/.test(s)) {
    return `"=""${s}"""`;
  }
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const toCsv = (columns: string[], rows: Array<Record<string, unknown>>): string => {
  const header = columns.map((c) => csvCell(prettyLabel(c))).join(',');
  const body = rows.map((r) => columns.map((c) => csvCell(r[c], c)).join(',')).join('\r\n');
  return `${header}\r\n${body}`;
};

const downloadCsv = (columns: string[], rows: Array<Record<string, unknown>>): void => {
  // Leading BOM so Excel detects UTF-8.
  const blob = new Blob([`\uFEFF${toCsv(columns, rows)}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'finley-export.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

// A table is a PREVIEW, not the full extract: show at most this many rows on
// screen (even when the whole portfolio was returned) and point to the CSV for
// the rest. Keeps a "list everything" answer skimmable; Download CSV has it all.
const PREVIEW_ROWS = 10;

/** Rows per page in the large view: enough to read down a list, few enough that
 * a 10,000-row answer never draws 10,000 rows at once. */
export const FULL_PAGE_ROWS = 100;

/** The page to show: the one asked for, or the last page there is when the rows
 * got fewer (a refinement in the large view replaced a long table by a short one). */
export const pageWithin = (page: number, rowCount: number): number =>
  Math.max(0, Math.min(page, Math.ceil(rowCount / FULL_PAGE_ROWS) - 1));

export interface FinleyTableProps {
  data: FinleyTableData;
  enableSort: boolean;
  /** The large view: every row, a page at a time, the first column (the row's
   * name) kept in view. Without it, the 10-row preview of the chat panel. */
  full?: boolean;
  /** Draws the Open button beside Download CSV (preview only). */
  onOpen?: () => void;
  /** Draws the Back to side panel button beside Download CSV (full only). */
  onBack?: () => void;
}

export const FinleyTable: React.FC<FinleyTableProps> = ({ data, enableSort, full = false, onOpen, onBack }) => {
  const columns = data.columns ?? [];
  const rows = data.rows ?? [];
  const [orderBy, setOrderBy] = useState<string | null>(null);
  const [order, setOrder] = useState<'asc' | 'desc'>('asc');
  const [requestedPage, setPage] = useState(0);
  // A new answer starts at its first page.
  useEffect(() => setPage(0), [data.rows]);
  const page = pageWithin(requestedPage, rows.length);

  const handleSort = (col: string) => {
    if (orderBy === col) {
      setOrder((o) => (o === 'asc' ? 'desc' : 'asc'));
    } else {
      setOrderBy(col);
      setOrder('asc');
    }
    setPage(0);
  };

  const sortedRows = useMemo(() => {
    if (!enableSort || !orderBy) return rows;
    const dir = order === 'asc' ? 1 : -1;
    return [...rows].sort((a, b) => {
      const av = a[orderBy];
      const bv = b[orderBy];
      // Nulls always sort last, regardless of direction.
      if (av == null && bv == null) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir;
      return String(av).localeCompare(String(bv), undefined, { numeric: true }) * dir;
    });
  }, [rows, orderBy, order, enableSort]);

  // Figures line up on the right so their digits can be compared down a column;
  // names, ids and years stay on the left.
  const numeric = useMemo(
    () =>
      new Set(
        columns.filter(
          (c) =>
            !isIdColumn(c) &&
            !isYearColumn(c) &&
            rows.some((r) => r[c] != null) &&
            rows.every((r) => r[c] == null || asNumber(r[c]) !== null),
        ),
      ),
    [columns, rows],
  );
  const align = (col: string) => (numeric.has(col) ? 'right' : 'left');

  const shown = full
    ? sortedRows.slice(page * FULL_PAGE_ROWS, (page + 1) * FULL_PAGE_ROWS)
    : sortedRows.slice(0, PREVIEW_ROWS);
  // The first column names the row (the account, the merchant): kept in view when
  // a wide table scrolls sideways. Its header sits above the other headers.
  const pinned = (col: string, header: boolean) =>
    full && col === columns[0]
      ? { position: 'sticky', left: 0, zIndex: header ? 3 : 1, bgcolor: 'background.paper' }
      : {};

  return (
    <Box className={full ? FULL_TABLE_CLASS : undefined}>
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mb: 0.5 }}>
        {onBack && full ? (
          <Button
            size="small"
            startIcon={<CloseFullscreen sx={{ fontSize: 14 }} />}
            onClick={onBack}
            sx={{ textTransform: 'none', color: 'text.secondary', fontSize: 12, minWidth: 0 }}
          >
            Back to side panel
          </Button>
        ) : null}
        {onOpen && !full ? (
          <Button
            size="small"
            startIcon={<OpenInFull sx={{ fontSize: 14 }} />}
            onClick={onOpen}
            // Only where the grown panel has room for a wide table.
            sx={{
              display: { xs: 'none', lg: 'inline-flex' },
              textTransform: 'none',
              color: 'text.secondary',
              fontSize: 12,
              minWidth: 0,
            }}
          >
            Open
          </Button>
        ) : null}
        <Button
          size="small"
          startIcon={<FileDownloadOutlined sx={{ fontSize: 16 }} />}
          onClick={() => downloadCsv(columns, sortedRows)}
          disabled={rows.length === 0}
          sx={{ textTransform: 'none', color: 'text.secondary', fontSize: 12, minWidth: 0 }}
        >
          Download CSV
        </Button>
      </Box>
      <TableContainer
        component={Paper}
        elevation={0}
        sx={{
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 2,
          // The full table scrolls in its own window inside the chat, so its header
          // and first column stay in view.
          maxHeight: full ? '60vh' : 360,
        }}
      >
        <Table size="small" stickyHeader>
        <TableHead>
          <TableRow>
            {columns.map((col) => (
              <TableCell
                key={col}
                align={align(col)}
                sx={{ fontWeight: 700, bgcolor: 'background.paper', whiteSpace: 'nowrap', ...pinned(col, true) }}
                sortDirection={enableSort && orderBy === col ? order : false}
              >
                {enableSort ? (
                  <TableSortLabel
                    active={orderBy === col}
                    direction={orderBy === col ? order : 'asc'}
                    onClick={() => handleSort(col)}
                  >
                    {prettyLabel(col)}
                  </TableSortLabel>
                ) : (
                  prettyLabel(col)
                )}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {shown.map((row, i) => (
            <TableRow key={i} hover>
              {columns.map((col) => (
                <TableCell key={col} align={align(col)} sx={pinned(col, false)}>
                  {formatCell(row[col], col)}
                </TableCell>
              ))}
            </TableRow>
          ))}
          {!full && sortedRows.length > PREVIEW_ROWS && (
            <TableRow>
              <TableCell
                colSpan={columns.length || 1}
                align="center"
                sx={{ color: 'text.disabled', letterSpacing: 4, py: 0.75, borderBottom: 'none' }}
              >
                ...
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
      </TableContainer>
      {full ? (
        <TablePagination
          component="div"
          count={sortedRows.length}
          page={page}
          onPageChange={(_, p) => setPage(p)}
          rowsPerPage={FULL_PAGE_ROWS}
          rowsPerPageOptions={[FULL_PAGE_ROWS]}
          labelDisplayedRows={({ from, to, count }) =>
            `${from.toLocaleString()}-${to.toLocaleString()} of ${count.toLocaleString()}`
          }
        />
      ) : null}
      {!full && sortedRows.length > PREVIEW_ROWS && (
        <Box sx={{ mt: 0.75, fontSize: 12, color: 'text.secondary' }}>
          Previewing the first {PREVIEW_ROWS} of {sortedRows.length.toLocaleString()} rows. Download the CSV above for all of them.
        </Box>
      )}
    </Box>
  );
};

// --- Bar / Line ------------------------------------------------------------

/**
 * Reshape { x_labels, series } into recharts row records.
 *
 * The x axis is keyed on `__i`, the row index, NOT on the label: recharts 3
 * resolves an axis tooltip by looking the hovered label up in the data
 * (findEntryInArray), so any two points sharing a label both resolve to the
 * first of them — a chart whose x labels repeat (every month of one year
 * labelled "2026", the same merchant name twice) then shows that first row's
 * numbers on every point. Indices are unique by construction; `__x` is kept on
 * the row so custom tooltips can still read the label off the payload.
 *
 * The Redshift Data API returns numeric columns as strings, so values are
 * coerced via asNumber. Anything non-numeric becomes null — a gap — rather
 * than 0, which would draw a data point that was never in the result.
 */
const toCartesianRows = (labels: string[], series: FinleyChartSeries[]) =>
  labels.map((label, i) => {
    const row: Record<string, number | string | null> = { __i: i, __x: label };
    series.forEach((s) => {
      row[s.name] = asNumber(s.data?.[i]) ?? null;
    });
    return row;
  });

/**
 * The series that actually measure something. A column of labels sent as a
 * series (a `month_label` next to the metric it labels) has nothing numeric in
 * it and would draw a flat line at zero plus a junk legend entry. If that would
 * leave nothing to draw, keep the original series rather than a blank chart.
 */
const plottableSeries = (data: FinleyCartesianChartData): FinleyChartSeries[] => {
  const series = data.series ?? [];
  const measured = series.filter((s) => (s.data ?? []).some((v) => asNumber(v) !== null));
  return measured.length ? measured : series;
};

const BarChartView: React.FC<{ data: FinleyCartesianChartData; theme: FinleyChartTheme }> = ({ data, theme }) => {
  const labels = data.x_labels ?? [];
  const series = plottableSeries(data);
  const rows = toCartesianRows(labels, series);
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={rows} margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
        <CartesianGrid {...theme.grid} />
        {/* A theme only carries styling, so the axis keeps its own dataKey and
            tick text (the ticks are row indices — see toCartesianRows). */}
        <XAxis
          {...theme.xAxis}
          dataKey="__i"
          tickFormatter={(i: number) => labels[i] ?? ''}
          interval={0}
          angle={rows.length > 6 ? -25 : 0}
          textAnchor={rows.length > 6 ? 'end' : 'middle'}
          height={rows.length > 6 ? 56 : 30}
        />
        <YAxis {...theme.yAxis} tickFormatter={formatCompact} />
        <ThemedTooltip theme={theme} labels={labels} />
        {series.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} />}
        {series.map((s, i) => (
          <Bar key={s.name} dataKey={s.name} fill={theme.palette[i % theme.palette.length]} radius={theme.barRadius} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
};

const LineChartView: React.FC<{ data: FinleyCartesianChartData; theme: FinleyChartTheme }> = ({ data, theme }) => {
  const labels = data.x_labels ?? [];
  const series = plottableSeries(data);
  const rows = toCartesianRows(labels, series);
  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={rows} margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
        <CartesianGrid {...theme.grid} />
        <XAxis {...theme.xAxis} dataKey="__i" tickFormatter={(i: number) => labels[i] ?? ''} />
        <YAxis {...theme.yAxis} tickFormatter={formatCompact} />
        <ThemedTooltip theme={theme} labels={labels} />
        {series.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} />}
        {series.map((s, i) => {
          const color = theme.palette[i % theme.palette.length];
          return (
            <Line
              key={s.name}
              {...theme.line}
              dataKey={s.name}
              stroke={color}
              activeDot={theme.activeDot ? (theme.activeDot(color) as object) : undefined}
            />
          );
        })}
      </LineChart>
    </ResponsiveContainer>
  );
};

// --- Pie -------------------------------------------------------------------

const PieChartView: React.FC<{ data: FinleyPieChartData; theme: FinleyChartTheme }> = ({ data, theme }) => {
  const slices = (data.slices ?? []).map((s) => ({ name: s.label, value: asNumber(s.value) ?? 0 }));
  return (
    <ResponsiveContainer width="100%" height={280}>
      <PieChart>
        <Pie data={slices} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} innerRadius={45} paddingAngle={2}>
          {slices.map((_, i) => (
            <Cell key={i} fill={theme.palette[i % theme.palette.length]} />
          ))}
        </Pie>
        <ThemedTooltip theme={theme} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
      </PieChart>
    </ResponsiveContainer>
  );
};

// --- View SQL --------------------------------------------------------------

const ViewSql: React.FC<{ sql: string }> = ({ sql }) => {
  const [open, setOpen] = useState(false);
  return (
    <Box sx={{ mt: 1 }}>
      <Button
        size="small"
        onClick={() => setOpen((o) => !o)}
        startIcon={<Code fontSize="small" />}
        endIcon={open ? <ExpandLess fontSize="small" /> : <ExpandMore fontSize="small" />}
        sx={{ textTransform: 'none', color: 'text.secondary', fontSize: 12 }}
      >
        View query
      </Button>
      <Collapse in={open}>
        <Box
          component="pre"
          sx={{
            mt: 0.5,
            p: 1.5,
            borderRadius: 1.5,
            bgcolor: 'rgba(15,23,42,0.92)',
            color: '#e2e8f0',
            fontSize: 11.5,
            lineHeight: 1.5,
            overflowX: 'auto',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
          }}
        >
          {sql}
        </Box>
      </Collapse>
    </Box>
  );
};

// --- Entry point -----------------------------------------------------------

/**
 * Renders the structured `data` payload from a Talk-to-Your-Data response based
 * on `response_type`. The assistant `message` is rendered separately (the chat
 * bubble); this component only renders the chart/table/KPI, any app-specific
 * actions, and the View-query toggle.
 */
export const FinleyDataRender: React.FC<FinleyDataRenderProps> = ({
  responseType,
  data,
  sql,
  chartTheme,
  enableSort = false,
  renderActions,
  showQuery = true,
  onOpen,
  full = false,
  onBack,
}) => {
  const theme = resolveChartTheme(chartTheme);
  // Gate the raw-SQL disclosure: hidden entirely in the partner app.
  const sqlNode = showQuery && sql ? <ViewSql sql={sql} /> : null;

  // `text` responses (and anything with no payload) render nothing here.
  if (!responseType || responseType === 'text') {
    return sqlNode;
  }

  if (data == null) {
    return (
      <Box>
        <Typography variant="body2" sx={{ color: 'text.secondary', fontStyle: 'italic' }}>
          No data found for your query.
        </Typography>
        {sqlNode}
      </Box>
    );
  }

  let chart: React.ReactNode = null;
  switch (responseType) {
    case 'kpi':
      chart = <KpiCard data={data as FinleyKpiData} />;
      break;
    case 'table':
      chart = (
        <FinleyTable
          data={data as FinleyTableData}
          enableSort={enableSort}
          full={full}
          onOpen={onOpen ? () => onOpen({ responseType, data: data as FinleyData, sql }) : undefined}
          onBack={onBack}
        />
      );
      break;
    case 'bar_chart':
      chart = <BarChartView data={data as FinleyCartesianChartData} theme={theme} />;
      break;
    case 'line_chart':
      chart = <LineChartView data={data as FinleyCartesianChartData} theme={theme} />;
      break;
    case 'pie_chart':
      chart = <PieChartView data={data as FinleyPieChartData} theme={theme} />;
      break;
    default:
      chart = null;
  }

  const actions = renderActions ? renderActions({ responseType, data: data as FinleyData, sql }) : null;

  return (
    <Box sx={{ width: '100%' }}>
      {chart}
      {actions ? <Box sx={{ mt: 1 }}>{actions}</Box> : null}
      {sqlNode}
    </Box>
  );
};
