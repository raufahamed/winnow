import { Popover, Typography } from "pure-raw-ui";

type Shortcut = { keys: string[]; label: string };

const SHORTCUTS: { group: string; items: Shortcut[] }[] = [
  {
    group: "Navigate",
    items: [
      { keys: ["←", "→"], label: "Previous / next photo" },
      { keys: ["↑", "↓"], label: "Row up / down" },
      { keys: ["Home", "End"], label: "First / last photo" },
    ],
  },
  {
    group: "Cull",
    items: [
      { keys: ["P"], label: "Pick & go to next" },
      { keys: ["X"], label: "Reject & go to next" },
      { keys: ["U"], label: "Unmark" },
    ],
  },
];

const Kbd = ({ children }: { children: string }) => (
  <kbd className="min-w-6 rounded border border-zinc-500 bg-zinc-800 px-1.5 py-0.5 text-center font-mono text-xs">
    {children}
  </kbd>
);

const InfoIcon = ({ className = "size-4" }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="10" />
    <path d="M12 16v-4" />
    <path d="M12 8h.01" />
  </svg>
);

export const InfoPopover = () => {
  return (
    <Popover __unsafeClassName="max-sm:hidden">
      <Popover.Trigger variant="secondary" size="small">
        <div className="flex items-center gap-1">
          <span>Info</span>
          <InfoIcon />
        </div>
      </Popover.Trigger>
      <Popover.Content background="yellow">
        <div className="flex w-full  flex-col gap-4">
          {SHORTCUTS.map(({ group, items }) => (
            <section key={group} className="flex flex-col gap-2">
              <Typography className="text-xs uppercase tracking-wide text-zinc-400">
                {group}
              </Typography>
              <dl className="flex flex-col gap-1.5">
                {items.map(({ keys, label }) => (
                  <div
                    key={label}
                    className="flex items-center justify-between gap-3"
                  >
                    <dt className="flex gap-1">
                      {keys.map((k) => (
                        <Kbd key={k}>{k}</Kbd>
                      ))}
                    </dt>
                    <Typography
                      as="dd"
                      __unsafeClassName="text-sm"
                      color="secondary"
                    >
                      {label}
                    </Typography>
                  </div>
                ))}
              </dl>
            </section>
          ))}
          <Typography className="text-xs text-zinc-500">
            Shortcuts don't work while you're typing or while a menu is open.
          </Typography>
        </div>
      </Popover.Content>
    </Popover>
  );
};
