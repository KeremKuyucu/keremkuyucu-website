/**
 * Reusable client-side CSV and JSON export utilities for the admin panel.
 * Adds UTF-8 BOM to CSV files so Turkish characters render properly in Excel.
 */

export interface CsvColumn<T> {
    key: keyof T;
    label: string;
    format?: (value: T[keyof T], row: T) => string | number | boolean | null | undefined;
}

function escapeCsvCell(value: unknown): string {
    if (value === null || value === undefined) return "";
    const str = String(value);
    if (/[",\r\n;]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
}

function triggerDownload(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportToCsv<T extends Record<string, unknown>>(
    filename: string,
    rows: T[],
    columns?: CsvColumn<T>[]
): void {
    if (!rows.length) return;

    const cols: CsvColumn<T>[] =
        columns ??
        Object.keys(rows[0]).map((key) => ({
            key: key as keyof T,
            label: key,
        }));

    const headerLine = cols.map((c) => escapeCsvCell(c.label)).join(",");
    const dataLines = rows.map((row) =>
        cols
            .map((c) => {
                const raw = c.format ? c.format(row[c.key], row) : row[c.key];
                return escapeCsvCell(raw);
            })
            .join(",")
    );

    const csvContent = "\uFEFF" + [headerLine, ...dataLines].join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    triggerDownload(blob, filename.endsWith(".csv") ? filename : `${filename}.csv`);
}

export function exportToJson<T>(filename: string, data: T): void {
    const jsonContent = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonContent], { type: "application/json;charset=utf-8;" });
    triggerDownload(blob, filename.endsWith(".json") ? filename : `${filename}.json`);
}
