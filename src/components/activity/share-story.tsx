"use client";

import { useState } from "react";
import { Copy, Download, Share2 } from "lucide-react";

type StoryProps = {
  name: string;
  title: string;
  detail: string;
  footnote: string;
  publicPath?: string;
};

function wrapText(canvas: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, line: number) {
  let row = "";
  for (const word of text.split(/\s+/)) {
    const next = row ? row + " " + word : word;
    if (row && canvas.measureText(next).width > width) {
      canvas.fillText(row, x, y);
      row = word;
      y += line;
    } else row = next;
  }
  if (row) canvas.fillText(row, x, y);
  return y + line;
}

async function renderStory(props: StoryProps) {
  const image = document.createElement("canvas");
  image.width = 1080;
  image.height = 1920;
  const ctx = image.getContext("2d");
  if (!ctx) throw new Error("Image unavailable");
  ctx.fillStyle = "#182820";
  ctx.fillRect(0, 0, 1080, 1920);
  ctx.strokeStyle = "#33483b";
  ctx.lineWidth = 3;
  for (let radius = 160; radius <= 780; radius += 100) {
    ctx.beginPath();
    ctx.arc(945, 310, radius, 0, 2 * Math.PI);
    ctx.stroke();
  }
  ctx.fillStyle = "#e6f78e";
  ctx.font = "bold 56px Arial";
  ctx.fillText("SusCo", 96, 180);
  ctx.fillStyle = "#f9fbef";
  ctx.font = "bold 91px Arial";
  const end = wrapText(ctx, props.title, 96, 610, 870, 102);
  ctx.fillStyle = "#e6f78e";
  ctx.font = "52px Arial";
  wrapText(ctx, props.detail, 98, end + 45, 860, 67);
  ctx.fillStyle = "#f9fbef";
  ctx.font = "bold 46px Arial";
  wrapText(ctx, props.name, 98, 1495, 860, 56);
  ctx.fillStyle = "#d3dcce";
  ctx.font = "34px Arial";
  wrapText(ctx, props.footnote, 98, 1650, 860, 47);
  const png = await new Promise<Blob | null>((resolve) => image.toBlob(resolve, "image/png"));
  if (!png) throw new Error("Image unavailable");
  return new File([png], "susco-story.png", { type: "image/png" });
}

export function ShareStory(props: StoryProps) {
  const [status, setStatus] = useState("");
  const [pending, setPending] = useState(false);

  async function exportStory(share: boolean) {
    setPending(true);
    setStatus("");
    try {
      const file = await renderStory(props);
      if (share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "My SusCo activity" });
      } else {
        const url = URL.createObjectURL(file);
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = file.name;
        anchor.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        setStatus("Story saved. You can add it to Instagram from your gallery.");
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        setStatus("The image could not be shared. Try downloading it.");
      }
    } finally {
      setPending(false);
    }
  }

  async function copyLink() {
    if (!props.publicPath) return;
    const url = new URL(props.publicPath, window.location.origin).href;
    try {
      await navigator.clipboard.writeText(url);
      setStatus("Public profile link copied.");
    } catch {
      setStatus(url);
    }
  }

  return (
    <div>
      <button className="activity-button" type="button" disabled={pending} onClick={() => exportStory(true)}><Share2 size={16} /> Share story</button>
      <details className="activity-options mt-3">
        <summary>More sharing options</summary>
        <div className="mt-3 flex flex-wrap gap-2">
          <button className="activity-button secondary" type="button" disabled={pending} onClick={() => exportStory(false)}><Download size={16} /> Download PNG</button>
          {props.publicPath && <button className="activity-button secondary" type="button" onClick={copyLink}><Copy size={16} /> Copy profile link</button>}
        </div>
      </details>
      {status && <p role="status" className="activity-copy break-words text-sm text-stone-600">{status}</p>}
    </div>
  );
}
