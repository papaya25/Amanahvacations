"use client";

/* The transfers work-queue. Active jobs first (soonest travel date on top —
   that's the pickup order), finished ones collapsed below. Every action
   reports to TutCasa first; the local card mirrors the outcome. */

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "../AdminUI";
import {
  addManualTransfer,
  confirmTransfer,
  completeTransfer,
  requestTransferDetails,
  setTransferCanceled,
  setTransferPaid,
  setTransferProvider,
  updateTransfer,
  type TransferJob,
} from "./actions";
import { deleteTransferJob } from "../tutcasa-tours/actions";
import { PAYMENT_METHODS, SOURCES } from "@/lib/accounting";

/** Where the transfer came from: TutCasa unless set otherwise (manual ones too — Maher: they are TutCasa guests). */
const sourceOf = (j: TransferJob) => j.acct?.source ?? "TutCasa";

/* One form, two jobs: "add manually" (blank) and per-card "Edit" (prefilled). */
export type TransferFields = {
  fullName: string; travelDate: string; kind: "pickup" | "dropoff";
  flightNumber: string; adults: number; kids: number; kidsAges: string[]; babySeat: boolean;
  guestPhone: string; home: string; note: string; provider: string; price: number; paymentMethod: string;
  source: string;
  collectedBy: string; // "" = automatic
  flightTime: string;
  driverCollects: number;
};

const BLANK: TransferFields = {
  fullName: "", travelDate: "", kind: "pickup", flightNumber: "", adults: 2, kids: 0, kidsAges: [],
  babySeat: false, guestPhone: "", home: "", note: "", provider: "", price: 0, paymentMethod: "",
  source: "TutCasa",
  collectedBy: "",
  flightTime: "",
  driverCollects: 0,
};

function TransferForm({
  initial,
  submitLabel,
  onSubmit,
  partnerNames,
}: {
  partnerNames: string[];
  initial: TransferFields;
  submitLabel: string;
  onSubmit: (f: TransferFields) => Promise<{ ok: boolean; error?: string }>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [f, setF] = useState(initial);
  const set = (k: string, v: string | number | boolean) => setF((p) => ({ ...p, [k]: v }));
  const inputCls = "w-full rounded-xl border-[1.5px] border-sand bg-white px-3.5 py-2.5 text-[13px] text-ink outline-none focus:border-forest";
  const labelCls = "mb-1 block text-[11px] font-semibold uppercase tracking-[1.2px] text-forest";

  const submit = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    const res = await onSubmit({ ...f, kidsAges: f.kidsAges.slice(0, f.kids).map((a) => a.trim()).filter(Boolean) });
    setBusy(false);
    if (!res.ok) setError(res.error ?? "Something went wrong.");
  };

  return (
    <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <div><span className={labelCls}>Guest name *</span><input className={inputCls} value={f.fullName} onChange={(e) => set("fullName", e.target.value)} /></div>
      <div><span className={labelCls}>Travel date *</span><input type="date" className={inputCls} value={f.travelDate} onChange={(e) => set("travelDate", e.target.value)} /></div>
      <div>
        <span className={labelCls}>Direction</span>
        <select className={inputCls} value={f.kind} onChange={(e) => set("kind", e.target.value)}>
          <option value="pickup">🛬 Pickup (airport → hotel)</option>
          <option value="dropoff">🛫 Drop-off (hotel → airport)</option>
        </select>
      </div>
      <div><span className={labelCls}>Flight</span><input className={inputCls} value={f.flightNumber} onChange={(e) => set("flightNumber", e.target.value)} placeholder="AM 512" /></div>
      <div><span className={labelCls}>{f.kind === "dropoff" ? "Pickup time at hotel" : "Landing time"}</span><input className={inputCls} value={f.flightTime} onChange={(e) => set("flightTime", e.target.value)} placeholder="5:15 PM" /></div>
      <div><span className={labelCls}>Adults</span><input type="number" min={1} className={inputCls} value={f.adults === 0 ? "" : f.adults} onChange={(e) => set("adults", Number(e.target.value) || 0)} /></div>
      <div><span className={labelCls}>Kids / babies</span><input type="number" min={0} className={inputCls} value={f.kids === 0 ? "" : f.kids} onChange={(e) => set("kids", Number(e.target.value) || 0)} placeholder="0" /></div>
      {f.kids > 0 && (
        <div className="sm:col-span-2">
          <span className={labelCls}>Age of each kid / baby</span>
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: f.kids }).map((_, i) => (
              <input
                key={i}
                className={inputCls + " !w-28"}
                value={f.kidsAges[i] ?? ""}
                onChange={(e) => {
                  const ages = [...f.kidsAges];
                  ages[i] = e.target.value;
                  setF((p) => ({ ...p, kidsAges: ages.slice(0, f.kids) }));
                }}
                placeholder={`Kid ${i + 1}`}
              />
            ))}
          </div>
        </div>
      )}
      <div><span className={labelCls}>Guest phone</span><input className={inputCls} value={f.guestPhone} onChange={(e) => set("guestPhone", e.target.value)} placeholder="+1 ..." /></div>
      <div>
        <span className={labelCls}>Came from</span>
        <select className={inputCls} value={f.source} onChange={(e) => set("source", e.target.value)}>
          {[...new Set([f.source, ...partnerNames, ...SOURCES])].map((s) => (<option key={s} value={s}>{s}</option>))}
        </select>
      </div>
      <div>
        <span className={labelCls}>Money collected by</span>
        <select className={inputCls} value={f.collectedBy} onChange={(e) => set("collectedBy", e.target.value)}>
          <option value="">Automatic ({f.source === "TutCasa" ? "TutCasa pays us" : "Amanah"})</option>
          {[...new Set(["Amanah", ...partnerNames])].map((n) => (<option key={n} value={n}>{n}</option>))}
        </select>
      </div>
      <div>
        <span className={labelCls}>Provider</span>
        <input list="transfer-providers" className={inputCls} value={f.provider} onChange={(e) => set("provider", e.target.value)} placeholder="Driver / company" />
        <datalist id="transfer-providers">{partnerNames.map((n) => <option key={n} value={n} />)}</datalist>
      </div>
      <div>
        <span className={labelCls}>Payment method</span>
        <select className={inputCls} value={f.paymentMethod} onChange={(e) => set("paymentMethod", e.target.value)}>
          <option value="">Not paid yet / unknown</option>
          {PAYMENT_METHODS.map((m) => (<option key={m} value={m}>{m}</option>))}
        </select>
      </div>
      <div><span className={labelCls}>Price</span><input type="number" min={0} className={inputCls} value={f.price === 0 ? "" : f.price} onChange={(e) => set("price", Number(e.target.value) || 0)} placeholder="MXN" /></div>
      <div><span className={labelCls}>Driver collects from guest</span><input type="number" min={0} className={inputCls} value={f.driverCollects === 0 ? "" : f.driverCollects} onChange={(e) => set("driverCollects", Number(e.target.value) || 0)} placeholder="MXN — empty = nothing" /></div>
      <div className="lg:col-span-2"><span className={labelCls}>Drop-off / pickup place</span><input className={inputCls} value={f.home} onChange={(e) => set("home", e.target.value)} placeholder="Hotel or villa name & area" /></div>
      <div><span className={labelCls}>Note</span><input className={inputCls} value={f.note} onChange={(e) => set("note", e.target.value)} placeholder="Baby seat brand, luggage, terminal…" /></div>
      <div className="flex items-end gap-3">
        <label className="flex h-[42px] items-center gap-2 text-[12.5px] text-ink">
          <input type="checkbox" checked={f.babySeat} onChange={(e) => set("babySeat", e.target.checked)} className="h-4 w-4 accent-forest" />
          Baby seat
        </label>
        <button
          onClick={submit}
          disabled={busy || !f.fullName.trim() || !f.travelDate}
          className="h-[42px] rounded-full bg-forest px-5 text-[13px] font-semibold text-white transition hover:opacity-90 disabled:opacity-40"
        >
          {busy ? "Saving…" : submitLabel}
        </button>
      </div>
      {error && <p className="text-[12.5px] font-medium text-terracotta lg:col-span-4">{error}</p>}
    </div>
  );
}

const STATUS_STYLE: Record<string, string> = {
  requested: "bg-amber-100 text-amber-800",
  need_details: "bg-orange-100 text-orange-800",
  confirmed: "bg-emerald-100 text-emerald-800",
  done: "bg-gray-200 text-gray-600",
  closed: "bg-gray-200 text-gray-500",
};

const STATUS_LABEL: Record<string, string> = {
  requested: "Requested",
  need_details: "Waiting on guest details",
  confirmed: "Confirmed",
  done: "Done",
  closed: "Canceled",
};

/** Accepted or done rides are the ones someone owes us for. */
// A package's transfer is paid with its package, not on its own.
const countsForPayment = (j: TransferJob) => (j.status === "confirmed" || j.status === "done") && !j.acct?.inPackage;
const fmtShort = (v: string) => new Date(v + "T00:00:00").toLocaleDateString("en-US", { day: "numeric", month: "short" });

const fmtDate = (v: string | null) =>
  v ? new Date(v + "T00:00:00").toLocaleDateString("en-US", { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : "—";

function JobCard({ job, partnerNames, highlight }: { job: TransferJob; partnerNames: string[]; highlight?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [noteOpen, setNoteOpen] = useState(false);
  const [note, setNote] = useState("");
  const [providerEdit, setProviderEdit] = useState(false);
  const [provider, setProvider] = useState(job.provider ?? "");
  const [editOpen, setEditOpen] = useState(false);

  const run = async (fn: () => Promise<{ ok: boolean; error?: string }>) => {
    if (busy) return;
    setBusy(true);
    setError("");
    const res = await fn();
    setBusy(false);
    if (!res.ok) setError(res.error ?? "Something went wrong.");
    else setNoteOpen(false);
    router.refresh();
  };

  const active = job.status === "requested" || job.status === "need_details" || job.status === "confirmed";
  // Manual transfers have no TutCasa side: only Done + delete apply.
  const isManual = job.transfer_id.startsWith("manual-");

  return (
    <div id={`transfer-${job.transfer_id}`} className={`scroll-mt-20 rounded-xl border bg-cream/40 p-4 ${highlight ? "border-forest ring-2 ring-forest/20" : "border-sand"}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="font-serif text-[19px] font-semibold text-ink">{job.full_name}</span>
          <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-bold text-sky-800">
            {job.kind === "dropoff" ? "🛫 Drop-off" : "🛬 Pickup"}
          </span>
          {job.acct?.order ? (
            <a href={`/admin/orders?open=${encodeURIComponent(job.acct.order)}`} className="rounded-full bg-forest/10 px-2 py-0.5 text-[11px] font-bold text-forest hover:underline">🌐 Website booking {job.acct.order}</a>
          ) : isManual && (
            <span className="rounded-full bg-forest/10 px-2 py-0.5 text-[11px] font-bold text-forest">✍️ Manual</span>
          )}
          {job.acct?.inPackage ? (
            <a href={`/admin/orders?open=${encodeURIComponent(job.acct.inPackage)}`} className="rounded-full bg-forest px-2 py-0.5 text-[11px] font-bold text-white hover:opacity-90" title="Priced in the package — edit it there">📦 In package {job.acct.inPackage}</a>
          ) : (
            <span className="rounded-full bg-gold/15 px-2 py-0.5 text-[11px] font-bold text-[#8a6a1e]">From: {sourceOf(job)}</span>
          )}
          {job.acct?.collectedBy && (
            <span className="rounded-full bg-sand px-2 py-0.5 text-[11px] font-bold text-ink/70">Paid to: {job.acct.collectedBy}</span>
          )}
          <span className="rounded-full border border-sand bg-white px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-forest">
            {job.ref}
          </span>
          <span className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wide ${STATUS_STYLE[job.status] ?? "bg-gray-100 text-gray-600"}`}>
            {STATUS_LABEL[job.status] ?? job.status}
          </span>
          {countsForPayment(job) && (
            <button
              onClick={() => run(() => setTransferPaid(job.transfer_id, !job.acct?.paid))}
              disabled={busy}
              aria-pressed={Boolean(job.acct?.paid)}
              title={job.acct?.paid ? "Click if it is not paid after all" : "Click when this transfer has been paid"}
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold transition disabled:opacity-40 ${
                job.acct?.paid
                  ? "border-emerald-300 bg-emerald-50 text-emerald-800 hover:border-emerald-600"
                  : "border-amber-300 bg-amber-50 text-amber-800 hover:border-amber-600"
              }`}
            >
              {job.acct?.paid ? `✓ Paid${job.acct.paidOn ? ` · ${fmtShort(job.acct.paidOn)}` : ""}` : "Not paid yet"}
            </button>
          )}
        </div>
        <div className="flex items-center gap-3">
          <a
            href={`/admin-print/transfers?id=${encodeURIComponent(job.transfer_id)}`}
            target="_blank"
            className="rounded-full border border-sand bg-white px-3 py-1 text-[11.5px] font-semibold text-forest hover:border-forest"
          >
            PDF for the driver
          </a>
          <div className="text-[13px] font-semibold text-ink">{fmtDate(job.travel_date)}</div>
        </div>
      </div>

      <div className="mt-3 grid gap-x-6 gap-y-1.5 text-[13px] text-ink/85 sm:grid-cols-2 lg:grid-cols-3">
        <div>✈️ Flight: <strong>{job.flight_number ?? "—"}</strong>{job.flight_time && <span> · {job.kind === "dropoff" ? "pickup" : "lands"} <strong>{job.flight_time}</strong></span>}</div>
        <div>👥 Passengers:{" "}
          <strong>
            {job.adults != null || job.kids != null
              ? `${job.adults ?? 0} adult${(job.adults ?? 0) !== 1 ? "s" : ""}${job.kids ? ` + ${job.kids} kid${job.kids !== 1 ? "s" : ""}` : ""}`
              : job.passengers ?? "—"}
          </strong>
          {job.kids_ages && <span className="text-sage"> (ages: {job.kids_ages})</span>}{job.baby_seat && <span className="ml-2 rounded-full bg-forest/10 px-2 py-0.5 text-[10.5px] font-bold text-forest">BABY SEAT</span>}</div>
        <div>🏡 Drop-off: <strong>{job.home ?? "—"}</strong></div>
        <div>
          📞 Guest:{" "}
          {job.guest_phone ? (
            <a
              className="font-semibold text-forest underline underline-offset-2"
              href={`https://wa.me/${job.guest_phone.replace(/\D/g, "")}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              {job.guest_phone}
            </a>
          ) : (
            "—"
          )}
        </div>
        <div>
          🚐 Provider:{" "}
          {providerEdit ? (
            <span className="inline-flex items-center gap-1.5">
              <input
                value={provider}
                onChange={(e) => setProvider(e.target.value)}
                placeholder="Driver / company"
                className="w-40 rounded-lg border-[1.5px] border-sand bg-white px-2 py-1 text-[12.5px] outline-none focus:border-forest"
                autoFocus
              />
              <button
                onClick={() => run(async () => { const r = await setTransferProvider(job.transfer_id, provider); if (r.ok) setProviderEdit(false); return r; })}
                disabled={busy}
                className="rounded-lg border-[1.5px] border-forest px-2 py-1 text-[12px] font-semibold text-forest hover:bg-forest hover:text-white disabled:opacity-40"
              >
                ✓
              </button>
            </span>
          ) : (
            <button
              onClick={() => setProviderEdit(true)}
              className={`underline decoration-dotted underline-offset-2 ${job.provider ? "font-semibold text-ink" : "text-sage"}`}
              title="Click to change"
            >
              {job.provider ?? "assign…"}
            </button>
          )}
        </div>
        {job.price != null && job.price > 0 && (
          <div>💰 Price: <strong>${Math.round(job.price).toLocaleString("en-US")} MXN</strong>{job.payment_method && <span className="text-sage"> · {job.payment_method}</span>}</div>
        )}
        {job.address && <div className="sm:col-span-2">📍 Address & unit: {job.address}</div>}
        {job.whatsapp && <div>💬 WhatsApp: {job.whatsapp}</div>}
        {job.note && <div className="sm:col-span-2">📝 Note: {job.note}</div>}
        {job.amanah_note && (
          <div className="sm:col-span-2 text-orange-800">↳ We asked: “{job.amanah_note}”</div>
        )}
        {job.last_answer && (
          <div className="sm:col-span-2 font-semibold text-emerald-800">✅ TutCasa answered: “{job.last_answer}”</div>
        )}
      </div>

      {active && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {job.status !== "confirmed" && (
            <button
              onClick={() => run(() => confirmTransfer(job.transfer_id))}
              disabled={busy || !job.travel_date}
              title={job.travel_date ? undefined : "Add the date first (Edit)"}
              className="rounded-full bg-forest px-4 py-2 text-[12.5px] font-semibold text-white transition hover:opacity-90 disabled:opacity-40"
            >
              ✓ Confirm
            </button>
          )}
          {job.status === "confirmed" && (
            <button
              onClick={() => run(() => completeTransfer(job.transfer_id))}
              disabled={busy}
              className="rounded-full bg-gradient-to-br from-terracotta to-gold px-4 py-2 text-[12.5px] font-semibold text-white transition hover:opacity-90 disabled:opacity-40"
            >
              Done (picked up)
            </button>
          )}
          {!isManual && (
            <button
              onClick={() => setNoteOpen((o) => !o)}
              disabled={busy}
              className="rounded-full border-[1.5px] border-sand bg-white px-4 py-2 text-[12.5px] font-semibold text-ink transition hover:border-forest disabled:opacity-40"
            >
              Need more details…
            </button>
          )}
</div>
      )}

      <div className="mt-2 flex flex-wrap gap-2">
        <button
          disabled={busy}
          onClick={() => setEditOpen((o) => !o)}
          className="rounded-full border border-sand bg-white px-3 py-1 text-[12px] font-semibold text-forest transition hover:border-forest disabled:opacity-40"
        >
          ✏️ {editOpen ? "Close edit" : "Edit"}
        </button>
        {active && (
          <button disabled={busy} onClick={() => { if (confirm(`Cancel ${job.full_name}'s transfer? It leaves Accounting, the calendar and the reminders. You can put it back later.${isManual ? "" : " TutCasa is not told automatically: tell them too."}`)) run(() => setTransferCanceled(job.transfer_id, true)); }}
            className="rounded-full border border-terracotta/50 bg-white px-3 py-1 text-[12px] font-semibold text-terracotta transition hover:border-terracotta disabled:opacity-40">
            ✕ Cancel transfer
          </button>
        )}
        {job.status === "closed" && (
          <button disabled={busy} onClick={() => run(() => setTransferCanceled(job.transfer_id, false))}
            className="rounded-full border border-sand bg-white px-3 py-1 text-[12px] font-semibold text-forest transition hover:border-forest disabled:opacity-40">
            ↩ Put back
          </button>
        )}
        <button disabled={busy} onClick={() => { if (confirm("Delete this transfer forever? It also disappears from Accounting and can't be undone. If the client canceled, use Cancel transfer instead.")) run(() => deleteTransferJob(job.transfer_id)); }}
          className="rounded-full border border-gray-300 px-3 py-1 text-[12px] font-semibold text-gray-500 transition hover:border-red-400 hover:text-red-600 disabled:opacity-40">
          🗑 Delete forever
        </button>
      </div>

      {editOpen && (
        <TransferForm
          initial={{
            fullName: job.full_name,
            travelDate: job.travel_date ?? "",
            kind: job.kind === "dropoff" ? "dropoff" : "pickup",
            flightNumber: job.flight_number ?? "",
            adults: job.adults ?? job.passengers ?? 2,
            kids: job.kids ?? 0,
            kidsAges: (job.kids_ages ?? "").split(",").map((a) => a.trim()).filter(Boolean),
            babySeat: job.baby_seat,
            guestPhone: job.guest_phone ?? "",
            home: job.home ?? "",
            note: job.note ?? "",
            provider: job.provider ?? "",
            price: job.price ?? 0,
            paymentMethod: job.payment_method ?? "",
            source: sourceOf(job),
            collectedBy: job.acct?.collectedBy ?? "",
            flightTime: job.flight_time ?? "",
            driverCollects: Number(job.driver_collects) || 0,
          }}
          partnerNames={partnerNames}
          submitLabel="Save changes"
          onSubmit={async (f) => {
            const res = await updateTransfer(job.transfer_id, { ...f, kidsAges: f.kidsAges.join(", ") });
            if (res.ok) {
              setEditOpen(false);
              router.refresh();
            }
            return res;
          }}
        />
      )}

      {noteOpen && active && (
        <div className="mt-3 flex gap-2">
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="What's missing? e.g. Which terminal / arrival time? (the guest sees this)"
            className="w-full rounded-xl border-[1.5px] border-sand bg-white px-3.5 py-2.5 text-[13px] text-ink outline-none focus:border-forest"
          />
          <button
            onClick={() => run(() => requestTransferDetails(job.transfer_id, note))}
            disabled={busy || !note.trim()}
            className="shrink-0 rounded-xl border-[1.5px] border-forest px-4 text-[12.5px] font-semibold text-forest transition hover:bg-forest hover:text-white disabled:opacity-40"
          >
            Send
          </button>
        </div>
      )}

      {error && <p className="mt-2 text-[12.5px] font-medium text-terracotta">{error}</p>}
    </div>
  );
}

function ManualAddForm({ partnerNames }: { partnerNames: string[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  return (
    <Card>
      <button
        onClick={() => setOpen((o) => !o)}
        className="rounded-full border-[1.5px] border-forest px-5 py-2 text-[13px] font-semibold text-forest transition hover:bg-forest hover:text-white"
      >
        {open ? "− Close" : "+ Add a transfer manually"}
      </button>
      {open && (
        <TransferForm
          initial={BLANK}
          partnerNames={partnerNames}
          submitLabel="Add transfer"
          onSubmit={async (f) => {
            const res = await addManualTransfer({ ...f, kidsAges: f.kidsAges.join(", ") });
            if (res.ok) {
              setOpen(false);
              router.refresh();
            }
            return res;
          }}
        />
      )}
    </Card>
  );
}

/* Three tabs: requested (awaiting our acceptance or guest details),
   upcoming (accepted/confirmed rides), completed (done or closed). */
const TABS = [
  { id: "requested", label: "Requested", statuses: ["requested", "need_details"], empty: "No transfer requests waiting — new TutCasa bookings appear here automatically." },
  { id: "upcoming", label: "Accepted / Upcoming", statuses: ["confirmed"], empty: "No upcoming transfers." },
  { id: "completed", label: "Completed / Canceled", statuses: ["done", "closed"], empty: "No completed or canceled transfers yet." },
] as const;

export default function TransfersClient({ initialJobs, partnerNames, openId }: { initialJobs: TransferJob[]; partnerNames: string[]; openId?: string }) {
  // Arriving from the calendar or an email (?open=ID): that transfer's tab, scrolled to it.
  // Otherwise land on whichever tab needs attention first.
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>(() => {
    const target = openId && initialJobs.find((j) => j.transfer_id === openId);
    if (target) return TABS.find((t) => (t.statuses as readonly string[]).includes(target.status))?.id ?? "upcoming";
    return initialJobs.some((j) => j.status === "requested" || j.status === "need_details") ? "requested" : "upcoming";
  });
  useEffect(() => {
    if (openId) document.getElementById(`transfer-${openId}`)?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [openId]);
  const current = TABS.find((t) => t.id === tab)!;
  const jobs = initialJobs.filter((j) => (current.statuses as readonly string[]).includes(j.status));
  // Completed: most recent ride first; the other tabs keep soonest-first.
  if (tab === "completed") jobs.reverse();

  const unpaid = initialJobs.filter((j) => countsForPayment(j) && !j.acct?.paid);
  const unpaidSum = unpaid.reduce((s, j) => s + (Number(j.price) || 0), 0);
  const noPrice = unpaid.filter((j) => !Number(j.price)).length;

  return (
    <>
      <ManualAddForm partnerNames={partnerNames} />
      <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-[13px] text-ink">
        {unpaid.length === 0 ? (
          <span className="font-semibold text-emerald-800">✓ Every accepted and completed transfer is marked paid.</span>
        ) : (
          <>
            <strong>Not paid yet: {unpaid.length} transfer{unpaid.length !== 1 ? "s" : ""} · ${unpaidSum.toLocaleString("en-US")} MXN</strong>
            {noPrice > 0 && <span className="text-sage"> (+ {noPrice} without a price yet)</span>}
            <span className="block text-[12px] text-sage">Click “Not paid yet” on a transfer once it’s paid. The money itself is still recorded in Accounting → payments.</span>
          </>
        )}
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        {TABS.map((t) => {
          const n = initialJobs.filter((j) => (t.statuses as readonly string[]).includes(j.status)).length;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`rounded-full px-4 py-2 text-[13px] font-semibold transition ${
                tab === t.id ? "bg-forest text-white" : "border border-sand bg-white text-ink hover:border-forest"
              }`}
            >
              {t.label} <span className={tab === t.id ? "opacity-80" : "text-sage"}>({n})</span>
            </button>
          );
        })}
      </div>
      {tab === "upcoming" && jobs.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-2 text-[12.5px]">
          <span className="text-sage">PDF list to send:</span>
          <a href="/admin-print/transfers" target="_blank" className="rounded-full border border-sand bg-white px-3 py-1 font-semibold text-forest hover:border-forest">
            All upcoming ({jobs.length})
          </a>
          {[...new Set(jobs.map((j) => j.provider).filter((p): p is string => Boolean(p)))].map((p) => (
            <a key={p} href={`/admin-print/transfers?provider=${encodeURIComponent(p)}`} target="_blank" className="rounded-full border border-sand bg-white px-3 py-1 font-semibold text-forest hover:border-forest">
              {p} ({jobs.filter((j) => j.provider === p).length})
            </a>
          ))}
        </div>
      )}
      <Card>
        {jobs.length === 0 ? (
          <p className="text-[13.5px] italic text-sage">{current.empty}</p>
        ) : (
          <div className={`space-y-3${tab === "completed" ? " opacity-80" : ""}`}>
            {jobs.map((j) => (
              <JobCard key={j.transfer_id} job={j} partnerNames={partnerNames} highlight={j.transfer_id === openId} />
            ))}
          </div>
        )}
      </Card>
    </>
  );
}
