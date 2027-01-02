import { Capacitor } from "@capacitor/core";

export function downloadCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | boolean | null | undefined>>
): void {
  const escapeCell = (value: string | number | boolean | null | undefined) => {
    const str = String(value ?? "");
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [
    headers.map(escapeCell).join(","),
    ...rows.map((row) => row.map(escapeCell).join(",")),
  ];
  const csvContent = lines.join("\r\n");

  const androidBridge = (
    window as Window & {
      AndroidBridge?: { saveCsvFile?: (name: string, content: string) => void };
    }
  ).AndroidBridge;
  if (Capacitor.isNativePlatform() && androidBridge?.saveCsvFile) {
    androidBridge.saveCsvFile(filename, csvContent);
    return;
  }

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
