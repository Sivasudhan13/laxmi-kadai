import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { FileSpreadsheet, FileText, Download, Search, CheckSquare, Square } from 'lucide-react';
import { adminFetch, formatINR } from '../lib/api';

interface ReportResponse {
  title: string;
  columns: Array<{ key: string; label: string }>;
  rows: Array<Record<string, string | number>>;
  summary: Record<string, number>;
}

const REPORT_TYPES = [
  { id: 'all_sales', label: 'Combined Sales (Online + POS + Wholesale)' },
  { id: 'pos_retail', label: 'Local Shop POS Retail Bills' },
  { id: 'wholesale_b2b', label: 'Wholesale B2B Invoices' },
  { id: 'online_orders', label: 'Online Store Orders' },
  { id: 'inventory_erp', label: 'ERP Inventory & Valuation' },
  { id: 'crm_customers', label: 'CRM Customer Directory' },
];

export function ReportsView() {
  const [reportType, setReportType] = useState('all_sales');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const qs = useMemo(() => {
    const p = new URLSearchParams({ type: reportType });
    if (from) p.set('from', from);
    if (to) p.set('to', to);
    return p.toString();
  }, [reportType, from, to]);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-reports', qs],
    queryFn: () => adminFetch<ReportResponse>(`/api/admin/reports?${qs}`),
  });

  const filteredRows = useMemo(() => {
    const rows = data?.rows || [];
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      Object.values(r).some((v) => String(v).toLowerCase().includes(q))
    );
  }, [data?.rows, search]);

  const exportRows = useMemo(() => {
    if (selectedIds.length === 0) return filteredRows;
    return filteredRows.filter((r) => selectedIds.includes(String(r.id)));
  }, [filteredRows, selectedIds]);

  const toggleRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleAll = () => {
    if (selectedIds.length === filteredRows.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredRows.map((r) => String(r.id)));
    }
  };

  const filePrefix = `laxmi-${reportType}-${new Date().toISOString().slice(0, 10)}`;

  const handleExportCSV = () => {
    if (!data || exportRows.length === 0) return;
    const headers = data.columns.map((c) => `"${c.label.replace(/"/g, '""')}"`).join(',');
    const lines = exportRows.map((row) =>
      data.columns
        .map((c) => `"${String(row[c.key] ?? '').replace(/"/g, '""')}"`)
        .join(',')
    );
    const csv = [headers, ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filePrefix}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportExcel = () => {
    if (!data || exportRows.length === 0) return;
    const formatted = exportRows.map((row) => {
      const obj: Record<string, string | number> = {};
      for (const col of data.columns) {
        obj[col.label] = row[col.key] ?? '';
      }
      return obj;
    });

    const summaryRows = Object.entries(data.summary || {}).map(([k, v]) => ({
      Metric: k,
      Value: v,
    }));

    const wb = XLSX.utils.book_new();
    const wsData = XLSX.utils.json_to_sheet(formatted);
    const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
    XLSX.utils.book_append_sheet(wb, wsData, 'Report Data');
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary');
    XLSX.writeFile(wb, `${filePrefix}.xlsx`);
  };

  const handleExportSpecialistPDF = () => {
    if (!data || exportRows.length === 0) return;
    const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });

    // Luxury Burgundy Header Band
    doc.setFillColor(63, 21, 37);
    doc.rect(0, 0, doc.internal.pageSize.getWidth(), 72, 'F');

    doc.setTextColor(197, 164, 109);
    doc.setFontSize(18);
    doc.text('LAXMI SILKS & READYMADES', 40, 32);

    doc.setTextColor(250, 248, 243);
    doc.setFontSize(11);
    doc.text(data.title, 40, 52);

    const dateRangeText =
      from || to ? `Period: ${from || 'Start'} to ${to || 'Present'}` : 'Period: All Time';
    doc.setFontSize(9);
    doc.text(
      `${dateRangeText}  |  Generated: ${new Date().toLocaleString('en-IN')}  |  Rows: ${exportRows.length}`,
      doc.internal.pageSize.getWidth() - 40,
      52,
      { align: 'right' }
    );

    // Summary KPI strip
    const summaryText = Object.entries(data.summary || {})
      .map(([k, v]) => `${k}: ${k.includes('INR') ? formatINR(v) : v}`)
      .join('   •   ');
    doc.setTextColor(36, 32, 30);
    doc.setFontSize(9);
    doc.text(summaryText, 40, 94);

    autoTable(doc, {
      startY: 110,
      head: [data.columns.map((c) => c.label)],
      body: exportRows.map((row) => data.columns.map((c) => String(row[c.key] ?? ''))),
      styles: { fontSize: 8, cellPadding: 5, textColor: [36, 32, 30] },
      headStyles: { fillColor: [103, 31, 50], textColor: [255, 255, 255], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [250, 248, 243] },
      margin: { left: 40, right: 40 },
    });

    doc.save(`${filePrefix}-specialist.pdf`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif-editorial text-3xl text-[#24201E]">
            Business Reports &amp; Exports
          </h2>
          <p className="text-xs text-[#24201E]/65">
            Filter by report type, date range, or select specific rows to export in CSV, Excel (.xlsx), or Specialist PDF.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleExportCSV}
            disabled={exportRows.length === 0}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E4DE] bg-white px-4 py-2 text-xs font-medium text-[#24201E] hover:border-[#671F32] disabled:opacity-45"
          >
            <Download className="h-3.5 w-3.5 text-[#671F32]" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={handleExportExcel}
            disabled={exportRows.length === 0}
            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-800 disabled:opacity-45"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>Export Excel (.xlsx)</span>
          </button>
          <button
            onClick={handleExportSpecialistPDF}
            disabled={exportRows.length === 0}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#671F32] px-4 py-2 text-xs font-medium text-white hover:bg-[#3F1525] disabled:opacity-45"
          >
            <FileText className="h-3.5 w-3.5 text-[#C5A46D]" />
            <span>Specialist Report PDF</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-[#E8E4DE] bg-white p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label className="block text-[11px] uppercase text-[#24201E]/60 mb-1">
            Select Report Data
          </label>
          <select
            value={reportType}
            onChange={(e) => {
              setReportType(e.target.value);
              setSelectedIds([]);
            }}
            className="w-full rounded-xl border border-[#E8E4DE] bg-white px-3 py-2 text-sm"
          >
            {REPORT_TYPES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] uppercase text-[#24201E]/60 mb-1">From Date</label>
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="w-full rounded-xl border border-[#E8E4DE] px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-[11px] uppercase text-[#24201E]/60 mb-1">To Date</label>
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="w-full rounded-xl border border-[#E8E4DE] px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-[11px] uppercase text-[#24201E]/60 mb-1">
            Filter Rows
          </label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#24201E]/45" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search inside report..."
              className="w-full rounded-xl border border-[#E8E4DE] pl-9 pr-3 py-2 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Summary Strip */}
      {data?.summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
          {Object.entries(data.summary).map(([key, val]) => (
            <div key={key} className="rounded-2xl border border-[#E8E4DE] bg-white p-4">
              <div className="text-[10px] uppercase tracking-[0.14em] text-[#24201E]/60">
                {key.replace(/INR$/, '')}
              </div>
              <div className="mt-1 font-serif-editorial text-2xl text-[#671F32]">
                {key.includes('INR') ? formatINR(val) : val}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Selection Bar */}
      <div className="flex items-center justify-between text-xs text-[#24201E]/70 px-1">
        <button
          onClick={toggleAll}
          className="inline-flex items-center gap-1.5 text-[#671F32] font-medium hover:underline"
        >
          {selectedIds.length === filteredRows.length && filteredRows.length > 0 ? (
            <CheckSquare className="h-4 w-4" />
          ) : (
            <Square className="h-4 w-4" />
          )}
          <span>
            {selectedIds.length === filteredRows.length && filteredRows.length > 0
              ? 'Deselect All'
              : 'Select All Rows'}
          </span>
        </button>
        <span>
          {selectedIds.length > 0
            ? `Exporting ${selectedIds.length} selected row(s)`
            : `Exporting all ${filteredRows.length} filtered row(s)`}
        </span>
      </div>

      {/* Data Table */}
      <div className="rounded-2xl border border-[#E8E4DE] bg-white overflow-x-auto">
        {isLoading ? (
          <div className="p-8 text-sm text-[#24201E]/60">Generating report...</div>
        ) : filteredRows.length === 0 ? (
          <div className="p-8 text-sm text-[#24201E]/60 text-center">
            No records match the selected report filters.
          </div>
        ) : (
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-[#E8E4DE] bg-[#FAF8F3] text-[11px] uppercase text-[#24201E]/60">
              <tr>
                <th className="p-3.5 w-10"></th>
                {data?.columns.map((c) => (
                  <th key={c.key} className="p-3.5 whitespace-nowrap">
                    {c.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E4DE]">
              {filteredRows.map((row) => {
                const id = String(row.id);
                const checked = selectedIds.includes(id);
                return (
                  <tr
                    key={id}
                    onClick={() => toggleRow(id)}
                    className={`cursor-pointer hover:bg-[#FAF8F3] ${
                      checked ? 'bg-[#F1ECE3]/65' : ''
                    }`}
                  >
                    <td className="p-3.5">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {}}
                        className="accent-[#671F32]"
                      />
                    </td>
                    {data?.columns.map((c) => (
                      <td key={c.key} className="p-3.5 whitespace-nowrap">
                        {c.label.includes('(INR)')
                          ? formatINR(Number(row[c.key] || 0))
                          : String(row[c.key] ?? '')}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
