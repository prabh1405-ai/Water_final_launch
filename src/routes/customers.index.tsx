import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PageNav } from "@/components/PageNav";
import { RATES, addCustomer, filterCustomersByAlphabet, pendingFor, rupees, useData } from "@/lib/store";

export const Route = createFileRoute("/customers/")({
  head: () => ({
    meta: [
      { title: "Customers — Water Can Accounts" },
      { name: "description", content: "All companies, contacts and their pending amounts." },
      { property: "og:title", content: "Customers — Water Can Accounts" },
      { property: "og:description", content: "All companies, contacts and their pending amounts." },
    ],
  }),
  component: CustomersPage,
});

function AddCustomerDialog() {
  const { customers } = useData();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [phone, setPhone] = useState("");
  const [rate, setRate] = useState("30");
  const [opening, setOpening] = useState("");
  const [openingCans, setOpeningCans] = useState("");
  const [notes, setNotes] = useState("");

  async function save() {
    const trimmed = name.trim();
    if (!trimmed) {
      toast.error("Enter a company name");
      return;
    }
    if (customers.some((c) => c.name.trim().toLowerCase() === trimmed.toLowerCase())) {
      toast.error("This company already exists");
      return;
    }
    const normalizedPhone = phone.replace(/\D/g, "");
    if (normalizedPhone && !/^\d{10}$/.test(normalizedPhone)) {
      toast.error("Enter a valid 10-digit phone number or leave it blank");
      return;
    }
    try {
      await addCustomer({
        name: trimmed,
        contact: contact.trim(),
        phone: normalizedPhone,
        defaultRate: Number(rate),
        openingPending: Math.max(0, Math.floor(Number(opening || 0))),
        openingCans: Math.max(0, Math.floor(Number(openingCans || 0))),
        notes: notes.trim(),
      });
    } catch (error) {
      toast.error(error instanceof Error ? `Could not add customer: ${error.message}` : "Could not add customer");
      return;
    }
    toast.success("Customer added");
    setName("");
    setContact("");
    setPhone("");
    setOpening("");
    setOpeningCans("");
    setNotes("");
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="h-11">+ Add Customer</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add Customer</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="c-name">Company name</Label>
            <Input id="c-name" className="h-11" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="c-contact">Contact person</Label>
              <Input
                id="c-contact"
                className="h-11"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="c-phone">Phone number</Label>
              <Input
                id="c-phone"
                inputMode="tel"
                type="tel"
                pattern="[0-9]{10}"
                placeholder="10-digit number (optional)"
                className="h-11"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
              />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label>Default rate per can</Label>
              <Select value={rate} onValueChange={setRate}>
                <SelectTrigger className="h-11 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {RATES.map((r) => (
                    <SelectItem key={r} value={String(r)}>
                      ₹{r}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="c-open">Opening pending (₹)</Label>
              <Input
                id="c-open"
                inputMode="numeric"
                className="h-11"
                placeholder="0"
                value={opening}
                onChange={(e) => setOpening(e.target.value.replace(/[^0-9]/g, ""))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="c-open-cans">Opening cans with them</Label>
              <Input
                id="c-open-cans"
                inputMode="numeric"
                className="h-11"
                placeholder="0"
                value={openingCans}
                onChange={(e) => setOpeningCans(e.target.value.replace(/[^0-9]/g, ""))}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="c-notes">Notes (optional)</Label>
            <Textarea id="c-notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <Button className="h-11 w-full" onClick={save}>
            Save customer
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function CustomersPage() {
  const data = useData();
  const [q, setQ] = useState("");

  const sections = useMemo(() => {
    const list = filterCustomersByAlphabet(data.customers, q);
    list.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));
    const grouped = new Map<string, { c: (typeof list)[number]; pending: number }[]>();
    for (const customer of list) {
      const initial = customer.name.trim().charAt(0).toUpperCase();
      const letter = /^[A-Z]$/.test(initial) ? initial : "#";
      const group = grouped.get(letter) ?? [];
      group.push({ c: customer, pending: pendingFor(data, customer) });
      grouped.set(letter, group);
    }
    return [...grouped].map(([letter, rows]) => ({ letter, rows }));
  }, [data, q]);
  const availableLetters = new Set(sections.map(({ letter }) => letter));
  const rowCount = sections.reduce((count, section) => count + section.rows.length, 0);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Customers</h1>
        <div className="flex items-center gap-2">
          <AddCustomerDialog />
        </div>
      </div>

      <Input
        className="mt-5 h-11"
        placeholder="Search company..."
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />

      <div className="mt-4 grid grid-cols-1 items-start gap-3 sm:grid-cols-[minmax(0,1fr)_3rem]">
        <div className="min-w-0 overflow-x-auto rounded-lg border border-border bg-card">
          <table className="w-full text-sm sm:table-fixed">
            <colgroup>
              <col className="sm:w-[44%]" />
              <col className="sm:w-[26%]" />
              <col className="sm:w-[20%]" />
              <col className="sm:w-[10%]" />
            </colgroup>
            <thead>
              <tr className="border-b border-border text-left text-muted-foreground">
                <th className="px-4 py-3 font-medium">Company</th>
                <th className="px-4 py-3 font-medium">Phone</th>
                <th className="px-4 py-3 text-right font-medium">Pending</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            {sections.map(({ letter, rows }) => (
              <tbody key={letter}>
                <tr id={`customer-letter-${letter}`} className="scroll-mt-4 border-b border-border bg-muted/50">
                  <th colSpan={4} className="px-4 py-2 text-left font-semibold">
                    {letter}
                  </th>
                </tr>
                {rows.map(({ c, pending }) => (
                  <tr key={c.id} className="border-b border-border last:border-0">
                    <td className="px-4 py-3 font-medium">{c.name}</td>
                    <td className="px-4 py-3 text-muted-foreground">{c.phone || "—"}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{rupees(pending)}</td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to="/customers/$id"
                        params={{ id: c.id }}
                        className="text-primary underline-offset-4 hover:underline"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            ))}
            {rowCount === 0 && (
              <tbody>
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">
                    No customers found
                  </td>
                </tr>
              </tbody>
            )}
          </table>
        </div>
        <nav
          aria-label="Jump to customer name"
          className="order-first sticky top-2 z-10 flex max-w-full shrink-0 flex-row items-center gap-1 overflow-x-auto rounded-md border border-border bg-card p-1 sm:order-last sm:top-4 sm:max-h-[calc(100vh-2rem)] sm:flex-col sm:overflow-x-hidden sm:overflow-y-auto"
        >
          {Array.from("ABCDEFGHIJKLMNOPQRSTUVWXYZ").map((letter) => (
            <button
              key={letter}
              type="button"
              disabled={!availableLetters.has(letter)}
              aria-label={`Jump to ${letter}`}
              onClick={() =>
                document.getElementById(`customer-letter-${letter}`)?.scrollIntoView({
                  behavior: "smooth",
                  block: "start",
                })
              }
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded text-sm font-medium text-primary hover:bg-accent disabled:cursor-not-allowed disabled:text-muted-foreground/40 sm:h-7 sm:w-10"
            >
              {letter}
            </button>
          ))}
          {availableLetters.has("#") && (
            <button
              type="button"
              aria-label="Jump to other customer names"
              onClick={() =>
                document.getElementById("customer-letter-#")?.scrollIntoView({
                  behavior: "smooth",
                  block: "start",
                })
              }
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded text-sm font-medium text-primary hover:bg-accent sm:h-7 sm:w-10"
            >
              #
            </button>
          )}
        </nav>
      </div>

      <PageNav current="/customers" />
    </div>
  );
}
