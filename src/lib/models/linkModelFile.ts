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
    const info = await linkOne(path);
    if (info) linked.push(info);
  }
  // The backend emits `models-updated` too; reload now so the new rows are
  // there as soon as the picker closes.
  if (linked.length) await useModelStore.getState().loadModels();
  return linked;
};

/** Link one file, or say why Handy can't use it. */
const linkOne = async (path: string): Promise<ModelInfo | null> => {
  const fail = (error: string) => {
    notify({
      title: i18n.t("settings.models.addFile.failed", {
        name: fileName(path),
        error,
      }),
      key: `link:${path}`,
    });
    return null;
  };
  try {
    const result = await commands.linkLocalModel(path);
    return result.status === "ok" ? result.data : fail(result.error);
  } catch (err) {
    return fail(String(err));
  }
};

/** Link a file Handy found on disk; null (with a toast) if it can't. */
export const linkModelPath = async (
  path: string,
): Promise<ModelInfo | null> => {
  const info = await linkOne(path);
  if (info) await useModelStore.getState().loadModels();
  return info;
};

/** Whether a model is a file the user linked from elsewhere on disk. */
export const isLinkedModel = (model: ModelInfo): boolean =>
  typeof model.source === "object" && "Linked" in model.source;
