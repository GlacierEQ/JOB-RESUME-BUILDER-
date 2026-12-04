import assert from "node:assert/strict";
import test from "node:test";
import { generateDynamicResume } from "../services/dynamic-generator";
import { compileDynamicApplication } from "../lib/dynamic-compiler";
import { mockJobDescriptionText, mockResume } from "../lib/mockData";

test("deterministic end-to-end compilation produces verified multi-format export artifacts without model keys", async () => {
  const generated = await generateDynamicResume({
    jdText: mockJobDescriptionText,
    resume: mockResume,
  });

  assert.equal(generated.report.deterministic, true);
  assert.equal(generated.report.modelUsed, false);
  assert.ok(generated.report.keywordCount > 0, "expected extracted JD keywords");

  const compilation = compileDynamicApplication(
    mockResume,
    generated.jdProfile,
    generated.tailored,
    generated.report,
  );

  const kinds = new Set(compilation.artifacts.map((a) => a.kind));
  assert.ok(kinds.has("ats"), "expected ATS plain-text export artifact");
  assert.ok(kinds.has("json"), "expected auditable JSON export artifact");
  assert.ok(kinds.has("html"), "expected printable HTML export artifact");
  assert.ok(
    compilation.artifacts.some((a) => a.filename === compilation.dynamic.impressiveHtmlFilename),
    "expected presentation-grade HTML export artifact",
  );
  assert.equal(compilation.boundary.humanReviewRequired, true);
  assert.equal(compilation.boundary.externalSubmissionPerformed, false);
});
