import { useMutation } from "@tanstack/react-query";

const API_BASE = "http://localhost:8000";

export interface CompileResult {
  blob: Blob;
  type: "pdf" | "html";
}

export function useCompileResume() {
  return useMutation<CompileResult, Error, { resume_id: number; variant_id?: number | null }>({
    mutationFn: async ({ resume_id, variant_id }) => {
      const body = JSON.stringify({ resume_id, variant_id: variant_id ?? null });
      const headers = { "Content-Type": "application/json" };

      // Try PDF first
      const pdfResponse = await fetch(`${API_BASE}/api/compile`, {
        method: "POST",
        headers,
        credentials: "include",
        body,
      });

      if (pdfResponse.ok) {
        return { blob: await pdfResponse.blob(), type: "pdf" as const };
      }

      // PDF failed — fall back to HTML preview
      const htmlResponse = await fetch(`${API_BASE}/api/compile/html`, {
        method: "POST",
        headers,
        credentials: "include",
        body,
      });

      if (htmlResponse.ok) {
        return { blob: await htmlResponse.blob(), type: "html" as const };
      }

      // Both failed
      let message = `Compile failed (${htmlResponse.status})`;
      try {
        const errBody = await htmlResponse.json();
        if (errBody.detail) message = String(errBody.detail);
      } catch {
        // ignore parse errors
      }
      throw new Error(message);
    },
  });
}

export function useExportResume() {
  return useMutation<Record<string, unknown>, Error, { resumeId: number }>({
    mutationFn: async ({ resumeId }) => {
      const response = await fetch(`${API_BASE}/api/export/${resumeId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      });

      if (!response.ok) {
        let message = `Export failed (${response.status})`;
        try {
          const body = await response.json();
          if (body.detail) message = String(body.detail);
        } catch {
          // ignore parse errors
        }
        throw new Error(message);
      }

      return response.json();
    },
  });
}
