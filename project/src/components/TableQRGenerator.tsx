import { useState, useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Coffee, MapPin, Printer, Plus, RotateCcw } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

const MAX_TABLES = 50;

export default function TableQRGenerator() {
  const { t } = useLanguage();
  const printRef = useRef<HTMLDivElement>(null);
  const [rangeStart, setRangeStart] = useState(1);
  const [rangeEnd, setRangeEnd] = useState(15);
  const [customTables, setCustomTables] = useState('');
  const [generatedTables, setGeneratedTables] = useState<string[]>([]);
  const [baseUrl] = useState(() => {
    return localStorage.getItem('ours_cafe_base_url') || window.location.origin;
  });

  const formatTableNumber = (num: number): string => {
    return `T-${String(num).padStart(2, '0')}`;
  };

  const parseCustomTables = (input: string): string[] => {
    return input
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)
      .map((s) => {
        if (s.toUpperCase().startsWith('T-')) return s.toUpperCase();
        const n = parseInt(s, 10);
        if (!isNaN(n) && n >= 1 && n <= 999) return formatTableNumber(n);
        return s.toUpperCase();
      })
      .slice(0, MAX_TABLES);
  };

  const handleGenerateRange = () => {
    const start = Math.max(1, Math.min(rangeStart, MAX_TABLES));
    const end = Math.max(start, Math.min(rangeEnd, MAX_TABLES));
    const tables: string[] = [];
    for (let i = start; i <= end; i++) {
      tables.push(formatTableNumber(i));
    }
    setGeneratedTables(tables);
  };

  const handleGenerateCustom = () => {
    const tables = parseCustomTables(customTables);
    if (tables.length > 0) {
      setGeneratedTables(tables);
    }
  };

  const handleReset = () => {
    setGeneratedTables([]);
    setCustomTables('');
    setRangeStart(1);
    setRangeEnd(15);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div>
      <div className="mb-6">
        <h2 className="font-display text-lg font-bold text-neutral-900 dark:text-white mb-1">
          {t.admin.qrGenerator}
        </h2>
        <p className="text-sm text-neutral-500 dark:text-neutral-400">
          {t.admin.qrSubtitle}
        </p>
      </div>

      {/* Controls - hidden on print */}
      <div className="no-print space-y-4 mb-6">
        {/* Range generator */}
        <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800">
          <h3 className="font-semibold text-sm text-neutral-900 dark:text-white mb-3">
            {t.admin.qrRangeTitle}
          </h3>
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[100px]">
              <label className="block text-xs font-semibold text-neutral-500 dark:text-neutral-400 mb-1.5">
                {t.admin.qrFrom}
              </label>
              <input
                type="number"
                min={1}
                max={MAX_TABLES}
                value={rangeStart}
                onChange={(e) => setRangeStart(parseInt(e.target.value) || 1)}
                className="w-full h-10 px-3 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-transparent focus:border-primary-400 outline-none text-sm text-neutral-900 dark:text-white"
              />
            </div>
            <div className="flex-1 min-w-[100px]">
              <label className="block text-xs font-semibold text-neutral-500 dark:text-neutral-400 mb-1.5">
                {t.admin.qrTo}
              </label>
              <input
                type="number"
                min={1}
                max={MAX_TABLES}
                value={rangeEnd}
                onChange={(e) => setRangeEnd(parseInt(e.target.value) || 1)}
                className="w-full h-10 px-3 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-transparent focus:border-primary-400 outline-none text-sm text-neutral-900 dark:text-white"
              />
            </div>
            <button
              onClick={handleGenerateRange}
              className="h-10 px-4 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold transition-colors flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              {t.admin.qrGenerate}
            </button>
          </div>
        </div>

        {/* Custom table input */}
        <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800">
          <h3 className="font-semibold text-sm text-neutral-900 dark:text-white mb-3">
            {t.admin.qrCustomTitle}
          </h3>
          <div className="flex gap-3">
            <input
              type="text"
              value={customTables}
              onChange={(e) => setCustomTables(e.target.value)}
              placeholder={t.admin.qrPlaceholder}
              className="flex-1 h-10 px-3 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-transparent focus:border-primary-400 outline-none text-sm text-neutral-900 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500"
            />
            <button
              onClick={handleGenerateCustom}
              className="h-10 px-4 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold transition-colors flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              {t.admin.qrGenerate}
            </button>
          </div>
        </div>

        {/* Action buttons */}
        {generatedTables.length > 0 && (
          <div className="flex items-center gap-3">
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 h-10 px-4 rounded-xl bg-success-500 hover:bg-success-600 text-white text-sm font-semibold transition-colors shadow-md shadow-success-500/20"
            >
              <Printer className="w-4 h-4" />
              {t.admin.qrPrintAll} ({generatedTables.length})
            </button>
            <button
              onClick={handleReset}
              className="flex items-center gap-2 h-10 px-4 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 text-sm font-semibold hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              {t.admin.qrReset}
            </button>
          </div>
        )}
      </div>

      {/* Generated QR Cards - also shown when printing */}
      {generatedTables.length > 0 && (
        <div
          ref={printRef}
          className="print-grid grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 print:gap-3"
        >
          {generatedTables.map((table) => {
            const url = `${baseUrl}/?table=${table}`;
            return (
              <div
                key={table}
                className="qr-card print:break-inside-avoid flex flex-col items-center p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800 print:border-neutral-200 print:bg-white shadow-sm print:shadow-none"
              >
                {/* Brand header */}
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center print:border print:border-primary-300">
                    <Coffee className="w-4 h-4 text-white print:text-primary-700" strokeWidth={2.5} />
                  </div>
                  <div className="text-left">
                    <p className="font-display text-sm font-bold text-neutral-900 print:text-black leading-tight">
                      {t.brand}
                    </p>
                    <div className="flex items-center gap-0.5 text-[10px] text-neutral-500 print:text-neutral-600 leading-tight">
                      <MapPin className="w-2.5 h-2.5" />
                      {t.location}
                    </div>
                  </div>
                </div>

                {/* QR Code */}
                <div className="p-3 rounded-xl bg-white print:bg-white border border-neutral-100 print:border-neutral-200 mb-3">
                  <QRCodeSVG
                    value={url}
                    size={140}
                    level="H"
                    includeMargin={false}
                    bgColor="#ffffff"
                    fgColor="#1a1a1a"
                  />
                </div>

                {/* Scan instruction */}
                <p className="text-xs font-medium text-neutral-500 print:text-neutral-600 mb-2 text-center">
                  {t.admin.qrScanToView}
                </p>

                {/* Table label */}
                <div className="px-4 py-1.5 rounded-full bg-primary-50 dark:bg-primary-900/30 border border-primary-200 dark:border-primary-800/50 print:bg-primary-50 print:border-primary-200">
                  <span className="text-sm font-bold text-primary-700 print:text-primary-800">
                    {t.admin.qrTableLabel} {table.replace('T-', '')}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {generatedTables.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="w-20 h-20 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center mb-4">
            <svg className="w-10 h-10 text-neutral-300 dark:text-neutral-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <rect x="3" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="3" width="7" height="7" rx="1" />
              <rect x="3" y="14" width="7" height="7" rx="1" />
              <rect x="14" y="14" width="3" height="3" />
              <rect x="18" y="14" width="3" height="3" />
              <rect x="14" y="18" width="3" height="3" />
              <rect x="18" y="18" width="3" height="3" />
            </svg>
          </div>
          <p className="text-sm font-medium text-neutral-500 dark:text-neutral-400">{t.admin.qrEmptyTitle}</p>
          <p className="text-xs text-neutral-400 dark:text-neutral-500 mt-1">{t.admin.qrEmptyHint}</p>
        </div>
      )}

      {/* Print-only page break */}
      <style>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 12mm;
          }
          body * {
            visibility: hidden;
          }
          .qr-card,
          .qr-card * {
            visibility: visible;
          }
          .no-print,
          .no-print * {
            display: none !important;
          }
          .print-grid {
            display: grid !important;
            grid-template-columns: repeat(3, 1fr) !important;
            gap: 10mm !important;
            width: 100% !important;
            padding: 0 !important;
            margin: 0 !important;
          }
          .qr-card {
            page-break-inside: avoid;
            break-inside: avoid;
            border: 1px solid #e5e5e5 !important;
            border-radius: 12px !important;
            padding: 8mm !important;
            display: flex !important;
            flex-direction: column !important;
            align-items: center !important;
            box-shadow: none !important;
            background: white !important;
          }
          .qr-card svg {
            width: 42mm !important;
            height: 42mm !important;
          }
        }
      `}</style>
    </div>
  );
}
