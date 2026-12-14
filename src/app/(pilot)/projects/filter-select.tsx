"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";

export function FilterSelect({
  label,
  name,
  value,
  options,
}: {
  label: string;
  name: string;
  value: string;
  options: { value: string; label: string }[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  return (
    <label className="v2-filter">
      <span className="k">{label}</span>
      <select
        name={name}
        value={value}
        aria-label={`Filter by ${label.toLowerCase()}`}
        onChange={(event) => {
          const next = new URLSearchParams(searchParams.toString());
          const selected = event.target.value;
          if (!selected || selected === "Any" || selected === "All") {
            next.delete(name);
          } else {
            next.set(name, selected);
          }
          next.delete("selected");
          const qs = next.toString();
          router.push(qs ? `${pathname}?${qs}` : pathname);
        }}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
