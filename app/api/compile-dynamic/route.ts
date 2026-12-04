import { NextResponse } from "next/server";
import { compileDynamicApplication } from "@/lib/dynamic-compiler";
import {
  readBoundedRequestJson,
  requestBoundaryStatus,
  requireBoundedJsonObject,
  requireBoundedText,
} from "@/lib/request-guards";
import { ResumeProfileSchema } from "@/lib/schemas";
import { generateDynamicResume } from "@/services/dynamic-generator";

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

/**
 * Deterministic, zero-API-key tailoring and multi-format artifact compilation endpoint.
 *
 * Accepts a bounded `{ jdText, resume }` payload, runs the deterministic JD keyword,
 * alignment, XYZ bullet strengthening, truthfulness, and Helix-boundary pipeline, and
 * returns all compiled export artifacts (ATS text, auditable JSON, printable HTML, and
 * presentation-grade HTML) ready for human review and download.
 */
export async function POST(request: Request) {
  try {
    const body = await readBoundedRequestJson(request);
    const jdText = requireBoundedText(body.jdText, "jdText");
    const rawResume = requireBoundedJsonObject(body.resume, "resume");
    const typedResume = ResumeProfileSchema.parse(rawResume);

    const generated = await generateDynamicResume({
      jdText,
      resume: typedResume,
    });
    const compilation = compileDynamicApplication(
      typedResume,
      generated.jdProfile,
      generated.tailored,
      generated.report,
    );

    return NextResponse.json({
      status: "compiled",
      deterministic: true,
      modelUsed: false,
      jdProfile: generated.jdProfile,
      tailoredResume: generated.tailored,
      report: generated.report,
      compilation,
      boundary: {
        modelOutputTrustedWithoutValidation: false,
        humanReviewRequired: true,
        serverPersistence: false,
        externalSubmission: false,
      },
    });
  } catch (error: unknown) {
    const status = requestBoundaryStatus(error);
    if (status >= 500) console.error("API compile-dynamic handler failed:", error);
    const message =
      status >= 500
        ? "An unexpected error occurred during deterministic compilation."
        : errorMessage(error, "The deterministic compilation request is invalid.");
    return NextResponse.json({ error: message }, { status });
  }
}
