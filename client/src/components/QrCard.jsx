import { useRef } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { FiDownload } from "react-icons/fi";

// QR code for a short link. The canvas is drawn at 512px so the downloaded
// PNG is sharp, and scaled down with CSS for display.
function QrCard({ link, size = 160, compact = false }) {
  const wrapperRef = useRef(null);

  const handleDownload = () => {
    const canvas = wrapperRef.current?.querySelector("canvas");
    if (!canvas) return;

    const anchor = document.createElement("a");
    anchor.href = canvas.toDataURL("image/png");
    anchor.download = `${link.short_code}-qr.png`;
    anchor.click();
  };

  return (
    <div className={`qr-block ${compact ? "qr-compact" : ""}`}>
      <div className="qr-frame" ref={wrapperRef} style={{ width: size, height: size }}>
        <QRCodeCanvas
          value={link.short_url}
          size={512}
          marginSize={2}
          level="M"
          fgColor="#0a0a0a"
          bgColor="#ffffff"
          style={{ width: "100%", height: "100%" }}
        />
      </div>

      {!compact && (
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={handleDownload}
        >
          <FiDownload size={16} />
          Download PNG
        </button>
      )}

      {compact && (
        <button
          type="button"
          className="qr-download-link"
          onClick={handleDownload}
        >
          Download QR
        </button>
      )}
    </div>
  );
}

export default QrCard;
