/** Protect, unprotect and delete buttons for one media file. */
export default function AssetProtection({ asset, busy, onProtect, onDelete }) {
  if (asset.protection === "protected") return <span className="asset-picker__protected">Protected Asset</span>;
  const button = (label, action) => (
    <button className="asset-picker__delete" disabled={busy} onClick={action} type="button">
      {label}
    </button>
  );
  if (asset.protection === "user-protected")
    return (
      <>
        <span className="asset-picker__protected">User protected</span>
        {button("Unprotect", () => onProtect(asset.path, false))}
      </>
    );
  return (
    <>
      {button("Protect", () => onProtect(asset.path, true))}
      {button("Delete", () => onDelete(asset.path))}
    </>
  );
}
