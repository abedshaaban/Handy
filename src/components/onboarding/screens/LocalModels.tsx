import React from "react";
import { useTranslation } from "react-i18next";
import { FilePlus, HardDrive, Link2, Loader2 } from "lucide-react";
import type { ModelInfo } from "@/bindings";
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

interface LocalModelsProps {
  models: ModelInfo[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onChooseFile: () => void;
  /** The file picker is open or a file is being checked. */
  choosing: boolean;
}

/** Speech models already on this computer, then a row to choose a file. */
export const LocalModels: React.FC<LocalModelsProps> = ({
  models,
  selectedId,
  onSelect,
  onChooseFile,
  choosing,
}) => {
  const { t } = useTranslation();

  const where = (m: ModelInfo) => {
    const path = linkedPathOf(m);
    if (path) return path;
    if (typeof m.source === "object" && "HuggingFace" in m.source)
      return t("onboarding.model.local.where.hf", {
        repo: m.source.HuggingFace.repo_id,
      });
    return t("onboarding.model.local.where.handy");
  };

  const tile =
    "grid size-[34px] shrink-0 place-items-center rounded-[9px] bg-wash text-ink-2";

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col gap-[10px] text-start">
      {models.length === 0 && (
        <p className="px-[4px] text-small text-ink-3">
          {t("onboarding.model.local.empty")}
        </p>
      )}
      {models.length > 0 && (
        <div
          role="radiogroup"
          aria-label={t("onboarding.model.local.title")}
          className="min-h-0 flex-initial overflow-y-auto rounded-panel border-[1.5px] border-line"
        >
          {models.map((m, i) => {
            const on = m.id === selectedId;
            const linked = Boolean(linkedPathOf(m));
            const Icon = linked ? Link2 : HardDrive;
            return (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => onSelect(m.id)}
                className={`grid w-full cursor-pointer grid-cols-[18px_34px_minmax(0,1fr)_auto] items-center gap-x-[12px] px-[16px] py-[10px] text-start focus:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-logo-primary ${i > 0 ? "border-t border-line" : ""} ${on ? "bg-wash" : "hover:bg-wash"}`}
              >
                <Radio checked={on} />
                <span className={tile}>
                  <Icon className="size-[16px]" aria-hidden="true" />
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="flex min-w-0 items-center gap-[8px]">
                    <span className="truncate text-small font-semibold text-text">
                      {m.name}
                    </span>
                    {linked && (
                      <Tag className="shrink-0">
                        {t("onboarding.model.local.linked")}
                      </Tag>
                    )}
                    {m.supports_streaming && (
                      <Tag className="shrink-0">
                        {t("modelTable.tags.preview")}
                      </Tag>
                    )}
                  </span>
                  {/* Long paths keep their file name: cut from the start. */}
                  <span
                    className="truncate text-label text-ink-3 [direction:rtl] text-left"
                    title={where(m)}
                  >
                    <bdi>{where(m)}</bdi>
                  </span>
                </span>
                <span className="text-label tabular-nums text-ink-3">
                  {formatModelSize(m.size_mb)}
                </span>
              </button>
            );
          })}
        </div>
      )}
      <button
        type="button"
        onClick={onChooseFile}
        disabled={choosing}
        className="grid flex-none cursor-pointer grid-cols-[18px_34px_minmax(0,1fr)] items-center gap-x-[12px] rounded-panel border-[1.5px] border-dashed border-line-strong px-[16px] py-[10px] text-start hover:border-solid hover:bg-wash focus:outline-none focus-visible:ring-1 focus-visible:ring-logo-primary disabled:cursor-default"
      >
        <span />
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
