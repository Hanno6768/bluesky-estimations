import type { CalcInput } from "@/lib/calc";

export type ExportRequest = {
  locale: "en" | "ar";
  digits?: "latn" | "arab";
} & ({ input: CalcInput } | { projectId: string });

/** Keep ExcelJS, databases and calculation internals out of the client bundle. */
export async function downloadExport(payload: ExportRequest): Promise<void> {
  const response = await fetch("/api/export", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    credentials: "same-origin",
  });

  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new Error(typeof error?.code === "string" ? error.code : "EXPORT_FAILED");
  }

  const header = response.headers.get("Content-Disposition") ?? "";
  const encoded = /filename\*=UTF-8''([^;]+)/i.exec(header)?.[1];
  const filename = encoded ? decodeURIComponent(encoded) : "BlueSky.xlsx";
  const url = URL.createObjectURL(await response.blob());
  try {
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    // Give the browser time to start the download before releasing the blob.
    window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
  }
}
