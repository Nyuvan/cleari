import { NextResponse } from "next/server";
import { getAiAdapter } from "@/lib/ai/index";
import { AiAdapterError } from "@/lib/ai/types";
import { validateFile } from "@/lib/validate";

export const runtime = "nodejs";

// Real document analysis takes longer than the M1 simulated wait; 60s is the
// server-side ceiling (the adapter itself retries once on transient failures).
const TIMEOUT_MS = 60_000;

export async function POST(request: Request) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Expected a multipart form upload." }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file was provided. Choose a PDF or image." }, { status: 400 });
  }

  // Server re-validates at the trust boundary; client checks are only UX.
  const validation = validateFile(file);
  if (!validation.ok) {
    return NextResponse.json({ error: validation.message }, { status: 400 });
  }

  const language = form.get("language") === "hi" ? "hi" : "en";

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const adapter = getAiAdapter();
    const result = await adapter.analyzeDocument({
      fileBuffer: buffer,
      mimeType: file.type || "application/pdf",
      fileName: file.name,
      language,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return NextResponse.json(result);
  } catch (err) {
    // Client-abort / timeout from AbortSignal.timeout surfaces as AbortError.
    if (err instanceof Error && (err.name === "AbortError" || err.name === "TimeoutError")) {
      return NextResponse.json(
        { error: "Analysis timed out. Try a smaller or clearer document.", type: "TIMEOUT" },
        { status: 504 }
      );
    }
    if (err instanceof AiAdapterError) {
      return NextResponse.json({ error: err.message, type: err.type }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Analysis failed unexpectedly. Please try again." }, { status: 500 });
  }
}
