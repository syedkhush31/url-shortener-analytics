import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { getErrorMessage, updateUrl } from "../services/api";
import {
  fromLocalInput,
  normalizeUrl,
  nowLocalInput,
  toLocalInput,
} from "../utils/format";

function EditLinkModal({ link, onClose, onSaved }) {
  const initialExpiry = toLocalInput(link.expires_at);

  const [destination, setDestination] = useState(link.original_url);
  const [title, setTitle] = useState(link.title || "");
  const [expiry, setExpiry] = useState(initialExpiry);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && !saving) onClose();
    };

    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [saving, onClose]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Only send what changed, so an unrelated edit never trips the
    // "expiry must be in the future" rule on an already expired link.
    const changes = {};
    const nextUrl = normalizeUrl(destination);

    if (nextUrl !== link.original_url) changes.original_url = nextUrl;
    if (title.trim() !== (link.title || "")) changes.title = title.trim();
    if (expiry !== initialExpiry) changes.expires_at = fromLocalInput(expiry);

    if (Object.keys(changes).length === 0) {
      onClose();
      return;
    }

    setSaving(true);

    try {
      const updated = await updateUrl(link.id, changes);
      toast.success("Link updated");
      onSaved(updated);
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not update the link."));
      setSaving(false);
    }
  };

  return (
    <div
      className="modal-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <form
        className="modal modal-wide"
        role="dialog"
        aria-modal="true"
        aria-label="Edit link"
        onSubmit={handleSubmit}
      >
        <h2>Edit link</h2>

        <div className="modal-fields">
          <label className="field">
            <span>Destination URL</span>
            <input
              type="text"
              inputMode="url"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              disabled={saving}
              required
            />
          </label>

          <label className="field">
            <span>Title</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={255}
              disabled={saving}
              placeholder="Optional"
            />
          </label>

          <label className="field">
            <span>Expiry date</span>
            <input
              type="datetime-local"
              value={expiry}
              min={expiry === initialExpiry ? undefined : nowLocalInput()}
              onChange={(e) => setExpiry(e.target.value)}
              disabled={saving}
            />
            <small>Clear the field to remove the expiry.</small>
          </label>

          <p className="muted modal-note">
            The short link <strong>{link.short_code}</strong> stays the same.
          </p>
        </div>

        <div className="modal-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
            disabled={saving}
          >
            Cancel
          </button>

          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Saving..." : "Save changes"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default EditLinkModal;
