import { describe, it, expect, vi, beforeEach } from "vitest";
vi.mock("@/lib/api/client", () => ({ apiRequest: vi.fn() }));
vi.mock("@/lib/auth/client", () => ({
  ensureCsrf: vi.fn().mockResolvedValue(undefined),
  currentPolicies: vi.fn().mockResolvedValue({ policies: [] }),
}));
import { apiRequest } from "@/lib/api/client";
import { ApiError } from "@/lib/api/error";
import { ensureCsrf } from "@/lib/auth/client";
import {
  createDraft,
  uploadFile,
  uploadWithRetry,
  removeUnconfirmedFile,
  removeFile,
  submitDraft,
  submissionOptions,
  type DraftReceipt,
} from "./data";
const api = vi.mocked(apiRequest);
const draft: DraftReceipt = {
  id: "draft-id",
  status: "draft",
  upload_token: "fictional-token",
  upload_token_expires_at: "2026-12-01T00:00:00Z",
};
beforeEach(() => {
  vi.clearAllMocks();
  api.mockResolvedValue({ data: draft });
});
describe("anonymous scoped submission transport", () => {
  it("loads both current policy versions and areas with a cold-start allowance", async () => {
    api.mockResolvedValueOnce({ data: { areas: [{ id: "area" }] } });
    api.mockResolvedValueOnce({ data: { approved: true, policies: [
      { type: "terms", version: "draft-v1" }, { type: "privacy", version: "draft-v1" },
    ] } });
    const result = await submissionOptions();
    expect(result.taxonomy.areas).toHaveLength(1);
    expect(api).toHaveBeenCalledWith("/taxonomy", { timeoutMs: 45000 });
    expect(api).toHaveBeenCalledWith("/policies/current", { timeoutMs: 45000 });
  });
  it("does not invent areas or policy versions when configuration is missing", async () => {
    api.mockResolvedValueOnce({ data: { areas: [] } });
    api.mockResolvedValueOnce({ data: { approved: true, policies: [] } });
    await expect(submissionOptions()).rejects.toThrow("Listing areas");
    api.mockResolvedValueOnce({ data: { areas: [{ id: "area" }] } });
    api.mockResolvedValueOnce({ data: { approved: true, policies: [] } });
    await expect(submissionOptions()).rejects.toThrow("Terms and Privacy");
  });
  it("creates a draft after CSRF bootstrap without granting a landlord account", async () => {
    const body = { landlord: { full_name: "Fictional owner" } };
    await createDraft(body);
    expect(ensureCsrf).toHaveBeenCalled();
    expect(api).toHaveBeenCalledWith(
      "/landlord-submissions",
      expect.objectContaining({ method: "POST", body }),
    );
  });
  it("uploads original bytes as multipart with the private capability only in its header", async () => {
    const file = new File(["test"], "proof.pdf", { type: "application/pdf" });
    await uploadFile(draft, file, "authorization_letter", "upload-id");
    const [path, options] = api.mock.calls[0];
    expect(path).toBe("/landlord-submissions/draft-id/files");
    expect(options?.headers).toEqual({
      "X-Upload-Token": "fictional-token",
      "Idempotency-Key": "upload-id",
    });
    const body = options?.body as FormData;
    expect(body.get("file")).toBe(file);
    expect(body.get("kind")).toBe("authorization_letter");
    expect(path).not.toContain("fictional-token");
    expect(options?.headers).not.toHaveProperty("Content-Type");
  });
  it("removes only the scoped file ID and submits using the same draft capability", async () => {
    await removeFile(draft, "uploaded-id");
    await submitDraft(draft);
    expect(api).toHaveBeenNthCalledWith(
      1,
      "/landlord-submissions/draft-id/files/uploaded-id",
      expect.objectContaining({
        method: "DELETE",
        headers: { "X-Upload-Token": "fictional-token" },
      }),
    );
    expect(api).toHaveBeenNthCalledWith(
      2,
      "/landlord-submissions/draft-id/submit",
      expect.objectContaining({
        method: "POST",
        headers: { "X-Upload-Token": "fictional-token" },
      }),
    );
  });
  it("propagates rejected uploads without automatic retry or fake success", async () => {
    api.mockRejectedValueOnce(new Error("service unavailable"));
    await expect(
      uploadFile(draft, new File(["x"], "x.jpg"), "photo", "upload-id"),
    ).rejects.toThrow("unavailable");
    expect(api).toHaveBeenCalledTimes(1);
  });
  it("retries unconfirmed uploads with the same ID, but never rejected files", async () => {
    vi.useFakeTimers();
    try {
      const file = new File(["x"], "x.jpg");
      const onRetry = vi.fn();
      const receipt = { file_id: "id-1", kind: "photo", size_bytes: 1, status: "uploaded" };
      api
        .mockRejectedValueOnce(new ApiError(0, "TIMEOUT", "Too long"))
        .mockRejectedValueOnce(new ApiError(502, "UPSTREAM_ERROR", "Bad gateway"))
        .mockResolvedValueOnce({ data: receipt });
      const pending = uploadWithRetry(draft, file, "photo", "id-1", onRetry);
      await vi.runAllTimersAsync();
      expect(await pending).toEqual(receipt);
      expect(onRetry).toHaveBeenCalledTimes(2);
      for (const [, options] of api.mock.calls)
        expect(options?.headers).toMatchObject({ "Idempotency-Key": "id-1" });
      api.mockClear();
      api.mockRejectedValue(new ApiError(415, "UNSUPPORTED_MEDIA_TYPE", "Bad file"));
      await expect(uploadWithRetry(draft, file, "photo", "id-2", onRetry)).rejects.toThrow("Bad file");
      expect(api).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });
  it("removes an unconfirmed upload whether or not it reached the server", async () => {
    api.mockRejectedValueOnce(new ApiError(404, "NOT_FOUND", "File not found."));
    await expect(removeUnconfirmedFile(draft, "id-1")).resolves.toBeUndefined();
    api.mockRejectedValueOnce(new ApiError(0, "TIMEOUT", "Too long"));
    await expect(removeUnconfirmedFile(draft, "id-1")).rejects.toThrow("Too long");
  });
});
