import { useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { FiChevronDown, FiCopy, FiCheck } from "react-icons/fi";
import QrCard from "./QrCard";
import { getErrorMessage, shortenUrl } from "../services/api";
import { copyText } from "../utils/clipboard";
import {
  fromLocalInput,
  nowLocalInput,
  normalizeUrl,
  stripProtocol,
} from "../utils/format";

function ShortenForm() {
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [alias, setAlias] = useState("");
  const [expiry, setExpiry] = useState("");
  const [showOptions, setShowOptions] = useState(false);

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!url.trim()) {
      toast.error("Enter a URL to shorten.");
      return;
    }

    if (expiry && new Date(expiry).getTime() <= Date.now()) {
      toast.error("Expiry must be in the future.");
      return;
    }

    setLoading(true);

    try {
      const link = await shortenUrl({
        original_url: normalizeUrl(url),
        title: title.trim() || undefined,
        custom_alias: alias.trim() || undefined,
        expires_at: fromLocalInput(expiry) || undefined,
      });

      setResult(link);
      setUrl("");
      setTitle("");
      setAlias("");
      setExpiry("");
      toast.success("Short link created");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <form className="shorten-form" onSubmit={handleSubmit}>
        <div className="shorten-row">
          <input
            type="text"
            inputMode="url"
            className="shorten-input"
            placeholder="Paste a long URL"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            disabled={loading}
            aria-label="URL to shorten"
            autoFocus
          />

          <button
            type="submit"
            className="btn btn-primary btn-lg"
            disabled={loading}
          >
            {loading ? "Shortening..." : "Shorten"}
          </button>
        </div>

        <button
          type="button"
          className={`options-toggle ${showOptions ? "open" : ""}`}
          onClick={() => setShowOptions((value) => !value)}
          aria-expanded={showOptions}
        >
          Options
          <FiChevronDown size={16} />
        </button>

        {showOptions && (
          <div className="options-grid">
            <label className="field">
              <span>Title</span>
              <input
                type="text"
                placeholder="Summer sale"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={255}
                disabled={loading}
              />
            </label>

            <label className="field">
              <span>Custom alias</span>
              <input
                type="text"
                placeholder="summer-sale"
                value={alias}
                onChange={(e) => setAlias(e.target.value)}
                maxLength={50}
                disabled={loading}
              />
            </label>

            <label className="field field-wide">
              <span>Expiry date</span>
              <input
                type="datetime-local"
                value={expiry}
                min={nowLocalInput()}
                onChange={(e) => setExpiry(e.target.value)}
                disabled={loading}
              />
              <small>Leave empty for a link that never expires.</small>
            </label>
          </div>
        )}
      </form>

      {result && <ResultCard link={result} />}
    </>
  );
}

function ResultCard({ link }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await copyText(link.short_url, "Short link copied");
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="card result-card">
      <div className="result-main">
        <span className="stat-label">Your short link</span>

        <a
          href={link.short_url}
          target="_blank"
          rel="noreferrer"
          className="result-url"
        >
          {stripProtocol(link.short_url)}
        </a>

        <div className="result-dest" title={link.original_url}>
          {link.original_url}
        </div>

        <div className="result-actions">
          <button type="button" className="btn btn-primary btn-sm" onClick={handleCopy}>
            {copied ? <FiCheck size={16} /> : <FiCopy size={16} />}
            {copied ? "Copied" : "Copy"}
          </button>

          <Link to={`/links/${link.id}`} className="btn btn-secondary btn-sm">
            View details
          </Link>
        </div>
      </div>

      <QrCard link={link} size={104} compact />
    </div>
  );
}

export default ShortenForm;
