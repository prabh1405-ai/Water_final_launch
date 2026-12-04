import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addCustomerGroup, filterCustomersByAlphabet, useData } from "@/lib/store";

export const Route = createFileRoute("/customers/groups")({
  head: () => ({
    meta: [
      { title: "Customer Groups — Water Can Accounts" },
      { name: "description", content: "Create and view groups of customers." },
    ],
  }),
  component: CustomerGroupsPage,
});

function CustomerGroupsPage() {
  const data = useData();
  const [name, setName] = useState("");
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [expandedGroupId, setExpandedGroupId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const customers = useMemo(
    () =>
      filterCustomersByAlphabet(data.customers, search).sort((a, b) =>
        a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
      ),
    [data.customers, search],
  );
  const groups = useMemo(
    () => [...data.customerGroups].sort((a, b) => a.createdAt - b.createdAt),
    [data.customerGroups],
  );

  function toggleCustomer(id: string) {
    setSelectedIds((ids) =>
      ids.includes(id) ? ids.filter((customerId) => customerId !== id) : [...ids, id],
    );
  }

  async function createGroup() {
    const trimmedName = name.trim();
    if (!trimmedName) {
      toast.error("Enter a group name");
      return;
    }
    if (selectedIds.length === 0) {
      toast.error("Select at least one customer");
      return;
    }
    setSaving(true);
    try {
      const groupId = await addCustomerGroup(trimmedName, selectedIds);
      setExpandedGroupId(groupId);
      setName("");
      setSearch("");
      setSelectedIds([]);
      toast.success("Customer group created");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? `Could not create group: ${error.message}`
          : "Could not create group",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Customer groups</h1>
        <Link to="/customers">
          <Button type="button" variant="outline">
            Back to customers
          </Button>
        </Link>
      </div>

      <section className="rounded-lg border border-border bg-card p-4 sm:p-6">
        <h2 className="text-lg font-semibold">Create group</h2>
        <div className="mt-4 space-y-4">
          <Input
            aria-label="Group name"
            className="h-11"
            placeholder="Group name"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <Input
            aria-label="Search customers"
            className="h-11"
            placeholder="Search customers..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <div className="max-h-80 overflow-y-auto rounded-md border border-border">
            {customers.map((customer) => {
              const selected = selectedIds.includes(customer.id);
              return (
                <button
                  key={customer.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleCustomer(customer.id)}
                  className={`flex min-h-12 w-full items-center justify-between gap-3 border-b border-border px-4 py-3 text-left last:border-0 ${
                    selected
                      ? "bg-green-100 font-medium text-green-900 dark:bg-green-950 dark:text-green-100"
                      : "hover:bg-accent"
                  }`}
                >
                  <span>{customer.name}</span>
                  {selected && <Check aria-label="Selected" className="size-5 shrink-0" />}
                </button>
              );
            })}
            {customers.length === 0 && (
              <p className="px-4 py-6 text-center text-sm text-muted-foreground">
                No customers found
              </p>
            )}
          </div>
          <p className="text-sm text-muted-foreground">{selectedIds.length} customer(s) selected</p>
          <Button
            type="button"
            className="h-11 w-full"
            disabled={saving}
            onClick={() => void createGroup()}
          >
            {saving ? "Creating group..." : "Create group"}
          </Button>
        </div>
      </section>

      <section className="mt-8 space-y-3" aria-label="Saved customer groups">
        {groups.map((group) => {
          const expanded = expandedGroupId === group.id;
          const members = group.customerIds
            .map((id) => data.customers.find((customer) => customer.id === id))
            .filter((customer) => customer !== undefined);
          return (
            <div key={group.id} className="overflow-hidden rounded-lg border border-border bg-card">
              <button
                type="button"
                aria-expanded={expanded}
                onClick={() => setExpandedGroupId(expanded ? null : group.id)}
                className="flex min-h-14 w-full items-center justify-between gap-3 px-4 py-3 text-left text-base font-bold text-red-700 hover:bg-accent dark:text-red-400"
              >
                <span>{group.name}</span>
                {expanded ? <ChevronUp aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}
              </button>
              {expanded && (
                <ul className="border-t border-border px-4 py-2">
                  {members.map((customer) => (
                    <li key={customer.id} className="border-b border-border py-3 last:border-0">
                      {customer.name}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
        {groups.length === 0 && (
          <p className="py-4 text-center text-sm text-muted-foreground">No groups created yet</p>
        )}
      </section>
    </main>
  );
}
