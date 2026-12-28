import { open } from "@tauri-apps/plugin-dialog";
import { commands, type ModelInfo } from "@/bindings";
import i18n from "@/i18n";
import { notify } from "@/stores/noticeStore";
import { useModelStore } from "@/stores/modelStore";

const fileName = (path: string) => path.split(/[\\/]/).pop() ?? path;

/**
 * Pick model files anywhere on disk and link them in place: Handy reads each
 * file where it is and never copies, moves or deletes it. A file Handy can't
 * load gets a toast saying why. Resolves to the models that were linked.
 */
export const pickAndLinkModelFiles = async (
  multiple: boolean,
): Promise<ModelInfo[]> => {
  const selected = await open({
    multiple,
    directory: false,
    filters: [
      {
        name: i18n.t("settings.models.addFile.filter"),
        extensions: ["gguf", "bin"],
      },
    ],
  });
  if (!selected) return [];
  const paths = Array.isArray(selected) ? selected : [selected];

  const linked: ModelInfo[] = [];
  for (const path of paths) {
    try {
      const result = await commands.linkLocalModel(path);
      if (result.status === "ok") {
        linked.push(result.data);
        continue;
      }
      notify({
        title: i18n.t("settings.models.addFile.failed", {
          name: fileName(path),
          error: result.error,
        }),
        key: `link:${path}`,
      });
    } catch (err) {
      notify({
        title: i18n.t("settings.models.addFile.failed", {
          name: fileName(path),
          error: String(err),
        }),
        key: `link:${path}`,
      });
    }
  }
  // The backend emits `models-updated` too; reload now so the new rows are
  // there as soon as the picker closes.
  if (linked.length) await useModelStore.getState().loadModels();
  return linked;
};

/** Whether a model is a file the user linked from elsewhere on disk. */
export const isLinkedModel = (model: ModelInfo): boolean =>
  typeof model.source === "object" && "Linked" in model.source;
