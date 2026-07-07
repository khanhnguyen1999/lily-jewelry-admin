"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export interface KeyValueRow {
  key: string;
  value: string;
}

interface KeyValueEditorProps {
  value: KeyValueRow[];
  onChange: (rows: KeyValueRow[]) => void;
}

export function KeyValueEditor({ value, onChange }: KeyValueEditorProps) {
  const update = (index: number, patch: Partial<KeyValueRow>) =>
    onChange(value.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  const remove = (index: number) => onChange(value.filter((_, i) => i !== index));

  return (
    <div className="space-y-2">
      {value.map((row, i) => (
        <div key={i} className="flex items-center gap-2">
          <Input
            value={row.key}
            placeholder="Key (vd: Collection)"
            className="flex-1"
            onChange={(e) => update(i, { key: e.target.value })}
          />
          <Input
            value={row.value}
            placeholder="Value (vd: Astrale Cerchi)"
            className="flex-[2]"
            onChange={(e) => update(i, { value: e.target.value })}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Xóa dòng"
            className="shrink-0 text-muted-foreground hover:text-destructive"
            onClick={() => remove(i)}
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => onChange([...value, { key: "", value: "" }])}
      >
        <Plus className="size-4" /> Thêm dòng
      </Button>
    </div>
  );
}
