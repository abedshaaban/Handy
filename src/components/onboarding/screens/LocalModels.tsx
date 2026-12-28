import React from "react";
import { useTranslation } from "react-i18next";
import { FilePlus, FileSearch, HardDrive, Link2, Loader2 } from "lucide-react";
import type { FoundModelFile, ModelInfo } from "@/bindings";
import { Radio } from "../../ui/Radio";
import { Tag } from "../../shared/Tag";
import { formatModelSize } from "@/lib/utils/format";
import { linkedPathOf } from "../../shared/modelTable/tableModel";

/** Linked files last, the rest by name, so what Handy found reads first. */
export const sortLocalModels = (models: ModelInfo[]): ModelInfo[] =>
  [...models].sort(
    (a, b) =>
      Number(Boolean(linkedPathOf(a))) - Number(Boolean(linkedPathOf(b))) ||
      a.name.localeCompare(b.name),
  );

/** The selection key of a found file, apart from model ids. */
export const foundKey = (path: string) => `file:${path}`;

/** Found files not linked yet: linking one moves it to the ready group. */
export const unlinkedFound = (
  found: FoundModelFile[] | null,
  models: ModelInfo[],
): FoundModelFile[] => {
  const linked = new Set(models.map(linkedPathOf).filter(Boolean));
  return (found ?? []).filter((f) => !linked.has(f.path));
};

interface Row {
  key: string;
  name: string;
  where: string;
  sizeMb: number;
  streaming: boolean;
  linked: boolean;
  Icon: typeof HardDrive;
}

interface LocalModelsProps {
  /** Models already in Handy and on disk. */
  models: ModelInfo[];
  /** Model files found elsewhere on disk; null while still looking. */
  found: FoundModelFile[] | null;
  selectedKey: string | null;
  onSelect: (key: string) => void;
  onChooseFile: () => void;
  /** The file picker is open, or a file is being linked. */
  choosing: boolean;
}

/** Speech models already on this computer, then a row to choose a file. */
export const LocalModels: React.FC<LocalModelsProps> = ({
  models,
  found,
  selectedKey,
  onSelect,
  onChooseFile,
  choosing,
}) => {
  const { t } = useTranslation();
  const searching = found === null;

  const whereOf = (m: ModelInfo) => {
    const path = linkedPathOf(m);
    if (path) return path;
    if (typeof m.source === "object" && "HuggingFace" in m.source)
      return t("onboarding.model.local.where.hf", {
        repo: m.source.HuggingFace.repo_id,
      });
    return t("onboarding.model.local.where.handy");
  };

  const ready: Row[] = models.map((m) => ({
    key: m.id,
    name: m.name,
    where: whereOf(m),
    sizeMb: Number(m.size_mb),
    streaming: m.supports_streaming,
    linked: Boolean(linkedPathOf(m)),
    Icon: linkedPathOf(m) ? Link2 : HardDrive,
  }));
  const elsewhere: Row[] = unlinkedFound(found, models).map((f) => ({
    key: foundKey(f.path),
    name: f.name,
    where: f.path,
    sizeMb: Number(f.size_mb),
    streaming: f.supports_streaming,
    linked: false,
    Icon: FileSearch,
  }));

  const tile =
    "grid size-[34px] shrink-0 place-items-center rounded-[9px] bg-wash text-ink-2";
  const rowGrid =
    "grid w-full grid-cols-[18px_34px_minmax(0,1fr)_auto] items-center gap-x-[12px] px-[16px] py-[10px] text-start";

  const row = (r: Row) => {
    const on = r.key === selectedKey;
    return (
      <button
        key={r.key}
        type="button"
        role="radio"
        aria-checked={on}
        onClick={() => onSelect(r.key)}
        className={`${rowGrid} cursor-pointer border-t border-line first:border-t-0 focus:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-logo-primary ${on ? "bg-wash" : "hover:bg-wash"}`}
      >
        <Radio checked={on} />
        <span className={tile}>
          <r.Icon className="size-[16px]" aria-hidden="true" />
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="flex min-w-0 items-center gap-[8px]">
            <span className="truncate text-small font-semibold text-text">
              {r.name}
            </span>
            {r.linked && (
              <Tag className="shrink-0">
                {t("onboarding.model.local.linked")}
              </Tag>
            )}
            {r.streaming && (
              <Tag className="shrink-0">{t("modelTable.tags.preview")}</Tag>
            )}
          </span>
          {/* Long paths keep their file name: cut from the start. */}
          <span
            className="truncate text-left text-label text-ink-3 [direction:rtl]"
            title={r.where}
          >
            <bdi>{r.where}</bdi>
          </span>
        </span>
        <span className="text-label tabular-nums text-ink-3">
          {formatModelSize(r.sizeMb)}
        </span>
      </button>
    );
  };

  /** A group's name over its rows, inside the one scrolling list. */
  const label = (text: string) => (
    <div className="sticky top-0 z-[1] border-b border-line bg-background px-[16px] pt-[8px] pb-[6px] text-label font-semibold uppercase tracking-[0.04em] text-ink-3">
      {text}
    </div>
  );

  const nothing = !searching && !ready.length && !elsewhere.length;

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col gap-[10px] text-start">
      {nothing ? (
        <p className="px-[4px] text-small text-ink-3">
          {t("onboarding.model.local.empty")}
        </p>
      ) : (
        <div
          role="radiogroup"
          aria-label={t("onboarding.model.local.title")}
          className="min-h-0 flex-initial overflow-y-auto rounded-panel border-[1.5px] border-line"
        >
          {ready.length > 0 && (
            <div>
              {label(t("onboarding.model.local.groups.ready"))}
              <div>{ready.map(row)}</div>
            </div>
          )}
          {(elsewhere.length > 0 || searching) && (
            <div className={ready.length ? "border-t border-line" : ""}>
              {label(t("onboarding.model.local.groups.found"))}
              <div>
                {elsewhere.map(row)}
                {searching && (
                  <div
                    className={`${rowGrid} border-t border-line first:border-t-0 text-small text-ink-3`}
                  >
                    <span />
                    <span className={tile}>
                      <Loader2
                        className="size-[16px] animate-spin"
                        aria-hidden="true"
                      />
                    </span>
                    <span>{t("onboarding.model.local.searching")}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
      <button
        type="button"
        onClick={onChooseFile}
        disabled={choosing}
        className="grid flex-none cursor-pointer grid-cols-[34px_minmax(0,1fr)] items-center gap-x-[12px] rounded-panel border-[1.5px] border-dashed border-line-strong px-[16px] py-[10px] text-start hover:border-solid hover:bg-wash focus:outline-none focus-visible:ring-1 focus-visible:ring-logo-primary disabled:cursor-default"
      >
        <span className={tile}>
          {choosing ? (
            <Loader2 className="size-[16px] animate-spin" aria-hidden="true" />
          ) : (
            <FilePlus className="size-[16px]" aria-hidden="true" />
          )}
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="text-small font-semibold text-text">
            {t("onboarding.model.local.chooseFile")}
          </span>
          <span className="truncate text-label text-ink-3">
            {t("onboarding.model.local.chooseFileHint")}
          </span>
        </span>
      </button>
    </div>
  );
};
