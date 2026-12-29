"use client";
import { useState } from "react";
import Link from "next/link";
import type { StaffDetail } from "@/types/staff-property";
import { ApiError } from "@/lib/api/error";
import { Button, buttonStyles } from "@/components/common/button";
import { Dropdown } from "@/components/common/dropdown";
import { priceText, StaffInputError, words } from "./model";
import { staffWrite } from "./data";

type Props = {
  record: StaffDetail;
  act: (job: () => Promise<string>) => Promise<boolean>;
  busy: boolean;
  reload: () => void;
};

const methods = ["phone", "whatsapp", "email", "in_person"].map((value) => ({
  value,
  label: value === "whatsapp" ? "WhatsApp" : words(value),
}));

function unavailable(record: StaffDetail) {
  if (record.status === "draft")
    return "The landlord has not submitted this listing yet.";
  if (record.status === "rejected" || record.status === "archived")
    return `This listing is ${record.status}. An admin must reopen it before it can be published.`;
  return "One-step publishing is not available right now. Use the detailed review below.";
}

export function QuickPublish({ record, act, busy, reload }: Props) {
  const [method, setMethod] = useState("phone"),
    [confirmed, setConfirmed] = useState(false);
  const holds = record.publication_holds ?? [];
  if (record.status === "published" && !holds.length)
    return (
      <section className="live-staff-panel">
        <h2>This listing is live</h2>
        <p>Clients can now find it on Kof&apos;a.</p>
        <Link className={buttonStyles()} href={`/properties/${record.slug}`}>
          View live listing
        </Link>
      </section>
    );
  if (!record.allowed_workflows?.includes("quick_publish"))
    return (
      <section className="live-staff-panel">
        <h2>Approve and publish</h2>
        {holds.length ? (
          <>
            <p>This listing is stopped for safety:</p>
            <ul>
              {holds.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </>
        ) : (
          <p>{unavailable(record)}</p>
        )}
      </section>
    );
  return (
    <form
      className="live-staff-panel"
      onSubmit={(e) => {
        e.preventDefault();
        void act(async () => {
          try {
            await staffWrite(
              `/admin/properties/${record.id}/quick-publish`,
              "POST",
              {
                checks_confirmed: confirmed,
                landlord_approved: confirmed,
                approval_method: method,
                version: record.version,
              },
            );
          } catch (cause) {
            if (
              cause instanceof ApiError &&
              cause.code === "VERSION_CONFLICT"
            ) {
              reload();
              throw new StaffInputError(
                "Someone else just updated this listing. The latest details are now shown. Check them, then publish again.",
              );
            }
            throw cause;
          }
          return "Approved and published. Clients can now see this listing.";
        });
      }}
    >
      <h2>Approve and publish</h2>
      <p>
        Price: {priceText(record.price.amount)}
        {record.listing_type === "rent" ? ` / ${record.price.period}` : ""}
      </p>
      <Dropdown
        label="How did the landlord confirm?"
        value={method}
        options={methods}
        onChange={(e) => setMethod(e.target.value)}
      />
      <label className="live-staff-confirm">
        <input
          type="checkbox"
          required
          checked={confirmed}
          onChange={(e) => setConfirmed(e.target.checked)}
        />
        <span>
          I checked the identity, ownership or authority documents, location,
          price and features, and the landlord agreed to this price and
          description.
        </span>
      </label>
      <Button type="submit" loading={busy}>
        Approve and publish
      </Button>
    </form>
  );
}
