import { useCallback, useEffect, useState } from "react";
import { deleteAsset, fetchAssets, setAssetProtection, uploadAsset } from "../services/api.js";

/**
 * The media files of one type, with upload, protect and delete. Actions report
 * problems through `error` and resolve to false when they did not happen.
 */
export function useMediaLibrary(type) {
  const [library, setLibrary] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = useCallback(async (action, failure) => {
    setBusy(true);
    setError("");
    try {
      return await action();
    } catch (problem) {
      setError(`${failure} ${problem.message || ""}`);
      return false;
    } finally {
      setBusy(false);
    }
  }, []);

  const load = useCallback(async () => {
    setLibrary(await fetchAssets());
    return true;
  }, []);
  const refresh = useCallback(() => run(load, "Could not load your media."), [run, load]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return {
    files: (type === "video" ? library?.videos : library?.images) || [],
    loaded: Boolean(library),
    busy,
    error,
    refresh,
    protect: (path, value) => run(async () => (await setAssetProtection(path, value), load()), "Protection update failed."),
    async remove(path) {
      if (!window.confirm("Delete this media file? This cannot be undone.")) return false;
      return run(async () => (await deleteAsset(path), load()), "Delete failed.");
    },
    /** Resolves to the new file's path. */
    upload: (file) =>
      run(async () => {
        const { path } = await uploadAsset(file, type);
        await load();
        return path;
      }, "Upload failed."),
  };
}
