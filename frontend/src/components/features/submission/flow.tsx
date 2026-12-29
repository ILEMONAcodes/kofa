"use client";
/* eslint-disable @next/next/no-img-element -- Exact Figma exports at intrinsic dimensions. */
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Input } from "@/components/common/input";
import { CanvasHeader } from "@/components/common/canvas-header";
import { Button, buttonStyles } from "@/components/common/button";
import { Dropdown } from "@/components/common/dropdown";
import { PopoverSelect } from "@/components/common/popover-select";
import { Modal } from "@/components/common/modal";
import { formatMoney, parseMoneyInput } from "@/lib/formatters/money";
import { ApiError } from "@/lib/api/error";
import {
  submissionOptions,
  createDraft,
  uploadWithRetry,
  removeFile,
  removeUnconfirmedFile,
  submitDraft,
  type DraftReceipt,
  type SubmissionReceipt,
  type EvidenceKind,
} from "./data";
import { submissionPayload, submissionArea, updateDraft } from "./payload";
import type { Taxonomy } from "@/types/filters";
import type { CurrentPolicies } from "@/types/auth";
import { MediaPicker, sampleMedia, type LocalMedia } from "./media";
import {
  screens,
  steps,
  emptyDraft,
  sampleDraft,
  stepProblem,
  displayValue,
  listingTitle,
  optionalProblem,
  suggestedTitle,
  type Draft,
  type Step,
} from "./model";
import { shrinkPhoto } from "./photo";
import {
  clearListing,
  contactOnly,
  hasPropertyDetails,
  readListing,
  saveListing,
  savedForDays,
} from "./saved";
const noSubscription = () => () => {};
export function SubmissionFlow() {
  const params = useSearchParams();
  const router = useRouter();
  const [reset, setReset] = useState(0);
  const preview = false;
  const mounted = useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );
  // Read once per listing, after hydration; later saves must not remount the form.
  const saved = useMemo(
    () => ({ listing: reset, draft: mounted ? readListing() : null }),
    [mounted, reset],
  );
  const requested = params.get("step");
  const step = steps.includes(requested as Step)
    ? (requested as Step)
    : "property";
  return (
    <Wizard
      key={`${saved.listing}-${saved.draft ? "restored" : "new"}`}
      initialDraft={saved.draft}
      onRestart={() => {
        router.replace("/landlord");
        setReset((v) => v + 1);
      }}
      preview={preview}
      step={step}
    />
  );
}
function Wizard({
  preview,
  step: requestedStep,
  onRestart,
  initialDraft,
}: {
  preview: boolean;
  step: Step;
  onRestart: () => void;
  initialDraft: Draft | null;
}) {
  const [receipt, setReceipt] = useState<SubmissionReceipt | null>(null);
  const step =
    requestedStep === "receipt" && !receipt ? "property" : requestedStep;
  const [configuration, setConfiguration] = useState<{
    taxonomy: Taxonomy;
    policies: CurrentPolicies;
  } | null>(null);
  const [configurationError, setConfigurationError] = useState("");
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const [progress, setProgress] = useState("");
  const [savedDraft, setSavedDraft] = useState<DraftReceipt | null>(null);
  const serverDraft = useRef<DraftReceipt | null>(null);
  const savedPayload = useRef("");
  const [evidenceKind, setEvidenceKind] =
    useState<EvidenceKind>("ownership_proof");
  const evidenceSnapshot = useRef<EvidenceKind>("ownership_proof");
  async function loadOptions() {
    setOptionsLoading(true);
    setConfigurationError("");
    try {
      const next = await submissionOptions();
      if (configuration && JSON.stringify(configuration.policies.policies) !== JSON.stringify(next.policies.policies))
        setConsent(c => ({ ...c, policies: false }));
      setConfiguration(next);
      setError("");
    } catch (issue) {
      setConfiguration(null);
      setConfigurationError(
        issue instanceof Error && !(issue instanceof ApiError) ? issue.message : "Listing options could not be loaded. Keep this page open and retry; your details and files are still here.",
      );
    } finally {
      setOptionsLoading(false);
    }
  }
  useEffect(() => {
    let active = true;
    submissionOptions()
      .then((value) => {
        if (active) setConfiguration(value);
      })
      .catch((issue) => {
        if (active)
          setConfigurationError(
            issue instanceof Error && !(issue instanceof ApiError) ? issue.message : "Listing options could not be loaded. Keep this page open and retry; your details and files are still here.",
          );
      }).finally(() => { if (active) setOptionsLoading(false); });
    return () => {
      active = false;
    };
  }, []);
  const failureText = (issue: unknown) =>
    issue instanceof ApiError
      ? issue.status >= 500
        ? `The listing service is unavailable. Keep this page open and try again.${issue.requestId ? ` Reference: ${issue.requestId}` : ""}`
        : [issue.message, ...issue.details.map((d) => d.message)].join(" ")
      : issue instanceof Error
        ? issue.message
        : "Unable to continue. Try again.";

  const router = useRouter();
  const [draft, setDraft] = useState<Draft>(
    preview ? sampleDraft : (initialDraft ?? emptyDraft),
  );
  const [restored, setRestored] = useState(
    () => !!initialDraft && hasPropertyDetails(initialDraft),
  );
  const more = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (receipt) saveListing(contactOnly(draft));
    else if (draft !== emptyDraft && draft !== initialDraft) saveListing(draft);
  }, [draft, receipt, initialDraft]);
  const [media, setMedia] = useState<LocalMedia[]>(
    preview
      ? [
          ...sampleMedia,
          {
            id: "sample-proof",
            kind: "document",
            name: "ownership-proof.pdf",
            sample: true,
          },
        ]
      : [],
  );
  const [error, setError] = useState("");

  const [policies, setPolicies] = useState(false);
  const [consent, setConsent] = useState({ owner: preview, policies: preview });
  const scroll = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const previous = useRef(step);
  const errorRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (error) {
      errorRef.current?.scrollIntoView({ block: "nearest" });
      errorRef.current?.focus();
    }
  }, [error]);
  useEffect(() => {
    scroll.current?.scrollTo(0, 0);
    if (previous.current !== step) heading.current?.focus();
    previous.current = step;
  }, [step]);
  const set = (key: string, value: string) => {
    if (busy || savedDraft) return;
    setDraft((d) => updateDraft(d, key, value));
    setError("");
  };
  const path = (next: Step, sample = preview) =>
    `/landlord?${sample ? "preview=1&" : ""}step=${next}`;
  const go = (next: Step) => {
    if (inFlight.current) return;
    if (
      savedDraft &&
      next === "property"
    ) {
      setError(
        "This draft has been saved. Finish its files and submission, or start a new listing to change its details.",
      );
      return;
    }
    setError("");
    router.push(path(next), { scroll: false });
  };
  const photoCount = media.filter((m) => m.kind === "photo").length,
    docCount = media.filter((m) => m.kind === "document").length;
  const data = screens[step];
  const field = (
    key: string,
    label: string,
    placeholder: string,
    optional = false,
    type = "text",
  ) => (
    <Input
      key={key}
      name={key}
      label={label}
      placeholder={placeholder}
      type={type}
      value={draft[key] ?? ""}
      onChange={(e) => set(key, e.target.value)}
      required={!optional}
      autoComplete={
        key === "full_name"
          ? "name"
          : key === "phone"
            ? "tel"
            : key === "email"
              ? "email"
              : undefined
      }
      minLength={
        key === "full_name"
          ? 2
          : key === "title" || key === "address"
            ? 5
            : undefined
      }
      maxLength={
        key === "full_name"
          ? 150
          : key === "title"
            ? 120
            : key === "address"
              ? 500
              : key === "hint"
                ? 160
                : key === "email"
                  ? 254
                  : undefined
      }
      disabled={busy || !!savedDraft}
      pattern={undefined}
      title={
        key === "phone"
          ? "Use international format, for example +2348012345678"
          : undefined
      }
    />
  );
  const select = (
    key: string,
    label: string,
    values: string[],
    other = true,
    optional = false,
  ) => {
    const options = values.map((value) => ({
      value,
      label:
        key === "period"
          ? `Per ${value}`
          : ({
              authorized_agent: "Authorised representative",
              property_manager: "Property manager",
            }[value] ??
            value.charAt(0).toUpperCase() +
              value.slice(1).replaceAll("_", " ")),
    }));
    return (
      <div key={key} className="listing-select-group">
        <Dropdown
          disabled={busy || !!savedDraft}
          label={label}
          name={key}
          value={draft[key] ?? ""}
          onChange={(e) => set(key, e.target.value)}
          required={!optional}
          options={[
            { value: "", label: optional ? "None" : ["bedrooms", "bathrooms"].includes(key) ? "Select" : "Choose an option" },
            ...options,
            ...(other ? [{ value: "other", label: "Other" }] : []),
          ]}
        />
        {["state", "city", "area"].includes(key) && (
          <img
            className="listing-source-chevron"
            src="/assets/search-chevron.svg"
            width="20"
            height="20"
            alt=""
          />
        )}
        {draft[key] === "other" &&
          field(
            `${key}Other`,
            `${label} — specify your preference`,
            "Specify your preference",
          )}
      </div>
    );
  };
  const callout = (title: string, text: string) => (
    <div className="auth-callout">
      <p>{title}</p>
      <p>{text}</p>
    </div>
  );
  const friendly = (key: string) => {
    const value = displayValue(draft, key).replaceAll("_", " ");
    return value.charAt(0).toUpperCase() + value.slice(1);
  };
  const moneyText = (raw: string) => {
    try {
      const amount = parseMoneyInput(raw ?? "");
      return amount === null ? "Price not provided" : formatMoney(amount);
    } catch {
      return "Invalid amount";
    }
  };
  const edit = (target: Step, label: string) => (
    <Button
      variant="subtle"
      disabled={busy || (!!savedDraft && target !== "uploads")}
      onClick={() => go(target)}
    >
      {label}
    </Button>
  );
  const money = (key: string, label: string, optional = false) => {
    const adjust = (direction: number) => {
      try {
        const amount = parseMoneyInput(draft[key] ?? "") ?? 0;
        const next = Math.max(0, amount + direction * 10000000);
        if (Number.isSafeInteger(next)) set(key, formatMoney(next).slice(1));
      } catch {
        setError("Enter a valid naira amount before adjusting it.");
      }
    };
    return (
      <div className="listing-money">
        <span className="listing-currency" aria-hidden="true">
          ₦
        </span>
        <Input
          label={label}
          name={key}
          placeholder={key === "price" ? "3,500,000" : "350,000"}
          inputMode="decimal"
          required={!optional}
          value={draft[key] ?? ""}
          onChange={(e) => set(key, e.target.value)}
        />
        <div>
          <button
            type="button"
            aria-label={`Decrease ${label.toLowerCase()} by 100,000 naira`}
            onClick={() => adjust(-1)}
          >
            −
          </button>
          <button
            type="button"
            aria-label={`Increase ${label.toLowerCase()} by 100,000 naira`}
            onClick={() => adjust(1)}
          >
            +
          </button>
        </div>
      </div>
    );
  };
  const states = [
    ...new Set(configuration?.taxonomy.areas.map((a) => a.state) ?? []),
  ];
  const cities = [
    ...new Set(
      configuration?.taxonomy.areas
        .filter((a) => a.state === draft.state)
        .map((a) => a.city) ?? [],
    ),
  ];
  // Ask only when there is a real choice, or the current value is not available.
  const needsChoice = (key: string, values: string[]) =>
    values.length > 1 || (!!configuration && !values.includes(draft[key]));
  const counts = Array.from({ length: 21 }, (_, i) => String(i));
  const listedTerms = [
    friendly("furnishing"),
    friendly("availability"),
    displayValue(draft, "payment_terms"),
    draft.negotiable === "yes" ? "Negotiable" : "Price not negotiable",
  ].join(" · ");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    const issue = stepProblem(step, draft, photoCount, docCount);
    if (issue) {
      if (step === "property" && optionalProblem(draft) === issue && more.current)
        more.current.open = true;
      setError(issue);
      return;
    }
    if (step !== "review") {
      if (step === "property") {
        if (!configuration) {
          setError("Retry listing options above before continuing. Your details are still here.");
          return;
        }
        if (!submissionArea(draft, configuration.taxonomy)) {
          setError("Choose the state, city and neighbourhood from the available options before continuing.");
          return;
        }
      }
      go(steps[steps.indexOf(step) + 1]);
      return;
    }
    for (const key of (["property", "uploads"] as const)) {
      const missing = stepProblem(key, draft, photoCount, docCount);
      if (missing) {
        go(key);
        setError(missing);
        return;
      }
    }
    if (!consent.owner || !consent.policies) {
      setError(
        "Confirm the listing information and policy checkbox before continuing.",
      );
      return;
    }
    if (!configuration) {
      setError(
        "Load the current listing options and policy versions before submitting.",
      );
      return;
    }
    let payload;
    try {
      payload = submissionPayload(
        draft,
        configuration.taxonomy,
        configuration.policies,
      );
    } catch (issue) {
      setError(failureText(issue));
      return;
    }
    const fingerprint = JSON.stringify(payload);
    if (serverDraft.current && savedPayload.current !== fingerprint) {
      setError(
        "The saved draft cannot be changed here. Start a new listing to change its details.",
      );
      return;
    }
    inFlight.current = true;
    setBusy(true);
    setError("");
    try {
      let remote = serverDraft.current;
      if (!remote) {
        setProgress("Saving your private draft…");
        // If this is not confirmed, trying again makes a new private draft. The
        // unused one keeps the status "draft" and can never be submitted from here.
        remote = await createDraft(payload);
        serverDraft.current = remote;
        setSavedDraft(remote);
        savedPayload.current = fingerprint;
        evidenceSnapshot.current = evidenceKind;
      }
      for (let i = 0; i < media.length; i++) {
        const item = media[i];
        if (item.serverId) continue;
        if (!item.file)
          throw new Error("Select the original file again before uploading.");
        setProgress(`Uploading file ${i + 1} of ${media.length}…`);
        setMedia((items) =>
          items.map((m) =>
            m.id === item.id ? { ...m, state: "uploading" } : m,
          ),
        );
        try {
          const uploaded = await uploadWithRetry(
            remote,
            item.kind === "photo" ? await shrinkPhoto(item.file) : item.file,
            item.kind === "document" ? evidenceSnapshot.current : item.kind,
            item.id,
            () =>
              setProgress(
                `Connection problem. Trying file ${i + 1} of ${media.length} again…`,
              ),
          );
          setMedia((items) =>
            items.map((m) =>
              m.id === item.id
                ? { ...m, serverId: uploaded.file_id, state: "uploaded" }
                : m,
            ),
          );
        } catch (issue) {
          setMedia((items) =>
            items.map((m) =>
              m.id === item.id
                ? { ...m, state: "error" }
                : m,
            ),
          );
          throw issue;
        }
      }
      setProgress("Sending your listing for review…");
      const confirmed = await submitDraft(remote);
      setReceipt(confirmed);
      setProgress("");
      router.push(path("receipt"), { scroll: false });
    } catch (issue) {
      setError(failureText(issue));
      setProgress(
        serverDraft.current
          ? "Not submitted yet. Uploaded files are kept. Press Submit for review to carry on from where it stopped, or remove the file that failed."
          : "Your draft was not confirmed. Check the error before trying again.",
      );
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }
  async function deleteMedia(item: LocalMedia) {
    if (inFlight.current)
      throw new Error("Wait for the current operation to finish.");
    inFlight.current = true;
    setBusy(true);
    try {
      if (item.serverId && serverDraft.current)
        await removeFile(serverDraft.current, item.serverId);
      else if (item.state === "error" && serverDraft.current)
        await removeUnconfirmedFile(serverDraft.current, item.id);
      setMedia((items) => items.filter((m) => m.id !== item.id));
      setError("");
    } catch (issue) {
      throw new Error(failureText(issue));
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return (
    <div
      className={`listing-screen listing-${step}`}
      data-figma-node={data.node}
    >
      <div className="listing-scroll" ref={scroll}>
        <CanvasHeader backHref="/properties" backLabel="Back to properties" context="Abuja" />
        <form
          className="surface-sheet listing-form"
          data-entrance="center"
          id="listing-form"
          onSubmit={(event) => void submit(event)}
        >
          <p className="listing-eyebrow">{data.eyebrow}</p>
          <h1 key={step} ref={heading} tabIndex={-1} data-entrance="left">
            {data.title}
          </h1>
          <p className="auth-description">{data.description}</p>
          {!receipt && (
            <p className="auth-small">
              Your typed details, including contact details and address, are
              saved on this device for {savedForDays} days. Photos and documents
              are not, so keep this page open once you add them.{" "}
              <button
                type="button"
                className="auth-text-link"
                disabled={busy}
                onClick={() => {
                  if (!window.confirm("Clear everything typed and selected for this listing?")) return;
                  clearListing();
                  onRestart();
                }}
              >
                Clear saved details
              </button>
            </p>
          )}
          {restored && !receipt && !savedDraft && (
            <div className="auth-callout" role="status">
              <p>Welcome back</p>
              <p>
                We restored what you typed. Photos and documents need to be
                selected again.
              </p>
              <button
                type="button"
                className="auth-text-link"
                onClick={() => setRestored(false)}
              >
                Dismiss
              </button>
            </div>
          )}
          {!configuration && !configurationError && (
            <p role="status">Loading listing options…</p>
          )}
          {configuration && !configuration.taxonomy.areas.length && (
            <p role="alert">
              No listing areas are available yet. Please contact our team before
              submitting.
            </p>
          )}
          {configurationError && (
            <div role="alert">
              <p>{configurationError}</p>
              <Button variant="secondary" disabled={optionsLoading} onClick={() => void loadOptions()}>
                Retry listing options
              </Button>
            </div>
          )}
          {savedDraft && !receipt && (
            <div className="auth-callout">
              <p>Draft saved</p>
              <p>
                Your details are saved privately. Finish the files below and
                submit. To change saved property or contact details, start a new
                listing.
              </p>
              <p>Draft ID: {savedDraft.id}</p>
              <Link
                href="/landlord"
                onClick={(e) => {
                  e.preventDefault();
                  if (!inFlight.current) onRestart();
                }}
              >
                Start a new listing
              </Link>
            </div>
          )}
          {progress && <p role="status">{progress}</p>}
          {busy && (
            <progress
              aria-label="Files confirmed uploaded"
              max={Math.max(1, media.length)}
              value={media.filter((m) => m.serverId).length}
            />
          )}

          {step === "property" && (
            <>
              <div className="listing-pair">
                {select("listing_type", "Rent or sale", ["rent", "sale"], false)}
                {select(
                  "property_type",
                  "Property type",
                  configuration?.taxonomy.property_types ?? [
                    "apartment",
                    "house",
                    "duplex",
                    "bungalow",
                    "terrace",
                    "studio",
                    "room",
                  ],
                  false,
                )}
              </div>
              {needsChoice("state", states) &&
                select("state", "State", states, false)}
              {needsChoice("city", cities) &&
                select("city", "City", cities, false)}
              {select(
                "area",
                "Neighbourhood",
                configuration?.taxonomy.areas
                  .filter(
                    (a) => a.state === draft.state && a.city === draft.city,
                  )
                  .map((a) => a.neighbourhood) ?? [],
                false,
              )}
              {field(
                "address",
                "Exact address (private)",
                "12 Example Street, Wuse 2",
              )}
              {money("price", "Price in naira")}
              {draft.listing_type === "rent" &&
                select("period", "Rent period", ["year", "month"], false)}
              <div className="listing-pair">
                {select("bedrooms", "Bedrooms", counts, false)}
                {select("bathrooms", "Bathrooms", counts, false)}
              </div>
              <label className="listing-textarea">
                Property description
                <textarea
                  name="description"
                  value={draft.description ?? ""}
                  onChange={(e) => set("description", e.target.value)}
                  required
                  minLength={20}
                  maxLength={5000}
                  className="field-control"
                  placeholder="Describe the space and what it offers"
                />
              </label>
              <details
                ref={more}
                className="listing-more"
                onInvalidCapture={(event) => {
                  event.currentTarget.open = true;
                }}
              >
                <summary>Add more details (optional)</summary>
                <p className="auth-small">
                  Unless you change them here, we will list: {listedTerms}.
                </p>
                <div className="listing-more-fields">
                  {field(
                    "title",
                    "Listing title",
                    suggestedTitle(draft) || "Written for you",
                    true,
                  )}
                  {select(
                    "furnishing",
                    "Furnishing",
                    configuration?.taxonomy.furnishing ?? [
                      "unfurnished",
                      "semi_furnished",
                      "furnished",
                    ],
                    false,
                  )}
                  {select(
                    "availability",
                    "Availability",
                    ["available", "under_offer", "unavailable"],
                    false,
                  )}
                  <PopoverSelect
                    label="Amenities"
                    title="Property amenities"
                    description="Choose all that apply."
                    multiple
                    value={draft.amenities ?? ""}
                    options={[
                      ...(configuration?.taxonomy.amenities.map((a) => ({
                        value: a.code,
                        label: a.label,
                      })) ?? []),
                      { value: "other", label: "Other" },
                    ]}
                    onChange={(value) => set("amenities", value)}
                  />
                  {draft.amenities?.split(",").includes("other") &&
                    field(
                      "amenitiesOther",
                      "Amenities — specify your preference",
                      "Specify your preference",
                    )}
                  {select("negotiable", "Negotiable?", ["no", "yes"], false)}
                  {select(
                    "payment_terms",
                    "Payment terms",
                    draft.listing_type === "rent"
                      ? ["1 year upfront", "6 months upfront", "Monthly payment"]
                      : ["Outright purchase", "Instalment payment"],
                  )}
                  {select(
                    "charge_label",
                    "Additional charge label",
                    ["Caution fee", "Service charge", "Maintenance charge"],
                    true,
                    true,
                  )}
                  {money("charge", "Additional charge in naira", true)}
                  {field(
                    "hint",
                    "Public location hint",
                    "Near the neighbourhood centre",
                    true,
                  )}
                  <label className="listing-textarea">
                    Landlord conditions
                    <textarea
                      name="conditions"
                      value={draft.conditions ?? ""}
                      onChange={(e) => set("conditions", e.target.value)}
                      maxLength={2000}
                      className="field-control"
                      placeholder="Any conditions prospective residents should know"
                    />
                  </label>
                </div>
              </details>
              <p className="auth-small">
                The public listing shows the neighbourhood, not the exact address.
                Neighbourhood missing? Contact our team through Help.
              </p>
            </>
          )}
          <div className="listing-media-fields" hidden={step !== "uploads"}>
            <Dropdown
              label="Evidence type"
              value={evidenceKind}
              disabled={busy || !!savedDraft}
              onChange={(e) => setEvidenceKind(e.target.value as EvidenceKind)}
              options={[
                { value: "ownership_proof", label: "Ownership proof" },
                {
                  value: "authorization_letter",
                  label: "Authorisation letter",
                },
              ]}
            />
            <MediaPicker
              media={media}
              onChange={setMedia}
              preview={false}
              busy={busy}
              lockedOrdering={!!savedDraft}
              onRemove={deleteMedia}
            />
          </div>
          {step === "review" && (
            <>
              {field("full_name", "Full name", "Your full name")}
              {field("phone", "Phone number", "08012345678", false, "tel")}
              {field(
                "email",
                "Email (optional)",
                "you@example.com",
                true,
                "email",
              )}
              {select(
                "relationship",
                "Relationship to property",
                ["owner", "authorized_agent", "developer", "property_manager"],
                false,
              )}
              <p className="auth-small">
                Your phone, email and evidence documents are never shown
                publicly. Clients speak with Kof’a.
              </p>
              {callout(
                listingTitle(draft) || "Your property",
                `${moneyText(draft.price)}${draft.listing_type === "rent" ? ` /${draft.period}` : ""} · ${displayValue(draft, "bedrooms")} bed · ${displayValue(draft, "bathrooms")} bath\n${listedTerms}${draft.charge_label ? `\n${displayValue(draft, "charge_label")}: ${moneyText(draft.charge)}` : ""}`,
              )}
              {edit("property", "Edit property")}
              {callout(
                "Photos and evidence",
                `${photoCount} photo${photoCount === 1 ? "" : "s"} · ${docCount} private document${docCount === 1 ? "" : "s"} · ${media.some((m) => m.kind === "video") ? "1 video" : "No video"}\nPhotos and video may be public after approval. Documents stay private.`,
              )}
              {edit("uploads", "Edit photos and evidence")}
              {(
                [
                  [
                    "owner",
                    "I confirm I am the owner or an authorised representative and the listing information is accurate.",
                  ],
                  [
                    "policies",
                    "I agree to the Terms and Privacy Policy for this submission.",
                  ],
                ] as const
              ).map(([key, label]) => (
                <label className="listing-consent" key={key}>
                  <span>
                    <input
                      type="checkbox"
                      required
                      disabled={busy || !!savedDraft}
                      checked={consent[key]}
                      onChange={(e) =>
                        setConsent((c) => ({ ...c, [key]: e.target.checked }))
                      }
                    />
                    <img
                      src="/assets/listing-check.svg"
                      width="20"
                      height="20"
                      alt=""
                    />
                  </span>
                  <span>{label}</span>
                </label>
              ))}
              <button
                type="button"
                className="auth-text-link"
                onClick={() => setPolicies(true)}
              >
                View Terms and Privacy Policy
              </button>
            </>
          )}
          {step === "receipt" && (
            <>
              <span className="listing-status">
                Submitted · Awaiting review
              </span>
              {callout("Your reference", receipt?.reference ?? "")}
              <p className="auth-description">
                Keep this reference. Our team will contact you using the details
                you provided. We will ask you to approve the advertised price
                and description before publication.
              </p>
              <p className="auth-small">
                No landlord account or public tracking dashboard is required.
              </p>
            </>
          )}
          {step === "verification" && (
            <>
              {[
                [
                  "Submission received",
                  "Your contact details, property information, photos and evidence reach our team.",
                ],
                [
                  "Staff review",
                  "We check the identity, ownership documents, location, price and features.",
                ],
                [
                  "Your approval",
                  "We contact you to confirm the advertised price and description.",
                ],
                [
                  "Publication decision",
                  "A property is published only after the required checks pass and current approval is recorded.",
                ],
              ].map(([title, text], i) => (
                <div className="listing-verification-step" key={title}>
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  <div>
                    <h2>{title}</h2>
                    <p className="auth-description">{text}</p>
                  </div>
                </div>
              ))}
              {callout(
                "Verification has a defined scope",
                "Verification confirms the checks listed. It is not a guarantee of legal title.",
              )}
            </>
          )}
          {error && (
            <p
              ref={errorRef}
              tabIndex={-1}
              className="listing-error"
              role="alert"
            >
              {error}
            </p>
          )}
        </form>
      </div>
      <div className="listing-actions">
        {step === "receipt" ? (
          <Button onClick={() => go("verification")}>{data.action}</Button>
        ) : step === "verification" ? (
          <Link className={buttonStyles()} href="/">
            {data.action}
          </Link>
        ) : (
          <Button
            form="listing-form"
            type="submit"
            loading={busy}
            disabled={(step === "property" || step === "review") && optionsLoading}
          >
            {data.action}
          </Button>
        )}
        {step === "property" || step === "verification" ? (
          <Link className={buttonStyles("subtle")} href="/properties">
            Back to browsing
          </Link>
        ) : step === "receipt" ? (
          <Link
            className={buttonStyles("subtle")}
            href="/landlord"
            onClick={(event) => {
              event.preventDefault();
              onRestart();
            }}
          >
            List another property
          </Link>
        ) : (
          <Button
            variant="subtle"
            onClick={() => go(steps[steps.indexOf(step) - 1])}
          >
            Back
          </Button>
        )}
      </div>
      <Modal
        open={policies}
        onClose={() => setPolicies(false)}
        title="Terms and Privacy Policy"
      >
        <p>
          Your submission records the policy versions you accept below. Your
          contact details and evidence stay private.
        </p>
        {configuration?.policies.policies.map((p) => (
          <p key={p.type}>
            <Link
              href={
                p.type === "terms" ? "/resources/terms" : "/resources/privacy"
              }
              target="_blank"
              rel="noreferrer"
            >
              {p.type === "terms" ? "Terms" : "Privacy"} · {p.version}
            </Link>
          </p>
        ))}
        {!configuration && <p>Load the current policy versions using “Retry listing options”.</p>}
        {configuration?.policies.policies.some(p => p.version.startsWith("draft")) &&
          <p>These are temporary MVP policy drafts pending legal review.</p>}
      </Modal>
    </div>
  );
}
