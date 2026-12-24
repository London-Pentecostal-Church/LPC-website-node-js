import { useEffect, useRef, useState } from "react";
import { downloadBlob } from "../../lib/browser.js";
import { newsletterMeta } from "../../lib/newsletter.js";
import { CARD_STYLES, drawShareCard } from "../../lib/shareCard.js";
import ModalDialog from "../common/ModalDialog.jsx";

const FILE_NAME = "lpc-news.png";

function canShareImages() {
  try {
    return Boolean(navigator.canShare?.({ files: [new File([""], FILE_NAME, { type: "image/png" })] }));
  } catch {
    return false;
  }
}

/** Turns the newsletter into a picture to share, download or copy as text. */
export default function ShareCardDialog({ news, onClose }) {
  const canvasRef = useRef(null);
  const [styleName, setStyleName] = useState("midnight");
  const [status, setStatus] = useState("");
  const [canShare] = useState(canShareImages);

  useEffect(() => {
    let active = true;
    const logo = new Image();
    const draw = () => active && drawShareCard(canvasRef.current, news, styleName, logo);
    logo.addEventListener("load", draw);
    logo.src = "./assets/images/brand/lpc-logo.png";
    draw();
    document.fonts?.load("800 64px Inter").then(draw).catch(() => {});
    return () => {
      active = false;
    };
  }, [news, styleName]);

  const imageFile = () =>
    new Promise((resolve, reject) =>
      canvasRef.current.toBlob(
        (blob) => (blob ? resolve(new File([blob], FILE_NAME, { type: "image/png" })) : reject(new Error("No image"))),
        "image/png",
      ),
    );

  async function share() {
    try {
      await navigator.share({ files: [await imageFile()], title: news.title, text: news.title });
      setStatus("Shared.");
    } catch (error) {
      if (error.name !== "AbortError") setStatus("Sharing is not available here. Download the image instead.");
    }
  }

  async function download() {
    try {
      downloadBlob(await imageFile(), FILE_NAME);
      setStatus("Image saved. It is ready to post or send.");
    } catch {
      setStatus("The image could not be created in this browser.");
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText([news.title, news.body, newsletterMeta(news)].filter(Boolean).join("\n\n"));
      setStatus("Text copied. It is ready to paste.");
    } catch {
      setStatus("Copying is not available in this browser.");
    }
  }

  return (
    <ModalDialog className="share-card-dialog" labelledBy="share-card-title" onClose={onClose}>
      <header>
        <div>
          <p className="section-label">Share the news</p>
          <h2 id="share-card-title">Send it as a card.</h2>
        </div>
        <button className="btn btn--outline" data-autofocus onClick={onClose} type="button">
          Close
        </button>
      </header>
      <div className="share-card-stage">
        <canvas aria-label={`Shareable card: ${news.title}`} height="1350" ref={canvasRef} role="img" width="1080" />
      </div>
      <div aria-label="Card style" className="share-card-styles" role="radiogroup">
        {Object.entries(CARD_STYLES).map(([key, style]) => (
          <button
            aria-checked={key === styleName}
            key={key}
            onClick={() => setStyleName(key)}
            role="radio"
            style={{ "--swatch-from": style.from, "--swatch-to": style.to, "--swatch-accent": style.accent }}
            type="button"
          >
            <span aria-hidden="true" />
            {style.label}
          </button>
        ))}
      </div>
      <div className="share-card-actions">
        {canShare && (
          <button className="btn btn--gold" onClick={share} type="button">
            Share
          </button>
        )}
        <button className={`btn ${canShare ? "btn--outline" : "btn--gold"}`} onClick={download} type="button">
          Download image
        </button>
        <button className="btn btn--outline" onClick={copy} type="button">
          Copy text
        </button>
      </div>
      <p className="share-card-status" role="status">
        {status}
      </p>
    </ModalDialog>
  );
}
