import { DropdownMenu, Typography } from "pure-raw-ui";
import { setFilter } from "../store/actions";
import { usePhotoStore } from "../store/usePhotoStore";
import type { Filter } from "../types";
import { selectCounts } from "../store/selector";

const OPTIONS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pick", label: "Picked" },
  { value: "reject", label: "Rejected" },
  { value: "unmarked", label: "Unmarked" },
];

function Row({ label, count }: { label: string; count: number }) {
  return (
    <span className="flex w-full items-center  gap-2">
      <Typography variant="caption" color="primary">
        {label}
      </Typography>
      <Typography variant="caption" color="primary">
        ({count.toLocaleString()})
      </Typography>
    </span>
  );
}

export function FilterMenu() {
  const filter = usePhotoStore((s) => s.filter);
  const counts = usePhotoStore(selectCounts);
  const current = OPTIONS.find((o) => o.value === filter)!;

  const renderItem = (o: (typeof OPTIONS)[number]) => (
    <DropdownMenu.RadioboxItem
      key={o.value}
      name="photo-filter"
      value={o.value}
      checked={filter === o.value}
      onSelect={(v) => setFilter(v as Filter)}
    >
      <Row label={o.label} count={counts[o.value]} />
    </DropdownMenu.RadioboxItem>
  );

  return (
    <DropdownMenu>
      <DropdownMenu.Trigger variant="secondary" size="small">
        {current.label}
      </DropdownMenu.Trigger>
      <DropdownMenu.Content side="bottom" align="end">
        {renderItem(OPTIONS[0])}
        <DropdownMenu.Seperator />
        {OPTIONS.slice(1).map(renderItem)}
      </DropdownMenu.Content>
    </DropdownMenu>
  );
}
