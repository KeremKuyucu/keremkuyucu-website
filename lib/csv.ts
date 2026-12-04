/**
 * Utilities for safely serializing data into RFC 4180 CSV with
 * spreadsheet formula-injection (DDE / CSV Injection) neutralization.
 */

const FORMULA_INJECTION_PREFIX_REGEX = /^[ \f\n\v]*[=+\-@\t\r]/;

/**
 * Escapes a single cell value for safe RFC 4180 CSV output:
 * - Converts null/undefined to an empty string.
 * - Neutralizes spreadsheet formula injection by prefixing values starting with
 *   `=`, `+`, `-`, `@`, `\t`, or `\r` (or leading whitespace followed by `=`, `+`, `-`, `@`)
 *   with a leading single quote (`'`).
 * - Escapes embedded double quotes (`"` -> `""`) and wraps the cell in double quotes.
 */
export function escapeCsvCell(value: unknown): string {
    if (value === null || value === undefined) {
        return '""';
    }

    let text = String(value);

    if (FORMULA_INJECTION_PREFIX_REGEX.test(text)) {
        text = `'${text}`;
    }

    const escaped = text.replace(/"/g, '""');
    return `"${escaped}"`;
}

/**
 * Builds a complete UTF-8 BOM-prefixed RFC 4180 CSV string from headers and rows,
 * safely escaping every header and data cell.
 */
export function buildCsvContent(
    headers: readonly string[],
    rows: ReadonlyArray<ReadonlyArray<unknown>>
): string {
    const headerLine = headers.map((header) => escapeCsvCell(header)).join(",");
    const dataLines = rows.map((row) => row.map((cell) => escapeCsvCell(cell)).join(","));
    return `\uFEFF${[headerLine, ...dataLines].join("\r\n")}`;
}
