import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { paintAmbience, paintingFrame } from "@/game/story/ambience";
import { paintings, type Page, type Scene } from "@/game/story/book";
import { paintingUrl } from "@/game/story/shelf";
import { MenuAction } from "./menu-action";

function Painting({ page, still }: { page: Page; still: boolean }) {
  const art = paintings[page.art];
  const [src, setSrc] = useState<string>();
  const [failed, setFailed] = useState(false);
  const [shown, setShown] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const image = useRef<HTMLImageElement>(null);

  useEffect(() => {
    let gone = false;
    setSrc(undefined);
    setFailed(false);
    setShown(false);
    paintingUrl(art.file).then(url => { if (!gone) setSrc(url); }, () => { if (!gone) setFailed(true); });
    return () => { gone = true; };
  }, [art.file]);

  useEffect(() => {
    const node = canvas.current, picture = image.current;
    if (!node || !picture || still || failed || !src) return;
    const draw = node.getContext("2d");
    if (!draw) return;
    let frame = 0, stopped = false;
    const start = performance.now();
    const fit = () => {
      const stage = node.parentElement?.getBoundingClientRect();
      if (!stage || !node.isConnected) return;
      const scale = Math.min(stage.width / paintingFrame.width, stage.height / paintingFrame.height);
      const width = paintingFrame.width * scale, height = paintingFrame.height * scale;
      node.style.width = `${width}px`;
      node.style.height = `${height}px`;
      node.style.left = `${(stage.width - width) / 2}px`;
      node.style.top = `${(stage.height - height) / 2}px`;
      node.style.right = "auto";
      node.style.bottom = "auto";
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      const pixelWidth = Math.max(1, Math.round(width * ratio)), pixelHeight = Math.max(1, Math.round(height * ratio));
      // Changing the backing size clears the canvas. Leave it alone when the painting is already that size.
      if (node.width !== pixelWidth || node.height !== pixelHeight) {
        node.width = pixelWidth;
        node.height = pixelHeight;
      }
      draw.setTransform(node.width / paintingFrame.width, 0, 0, node.height / paintingFrame.height, 0, 0);
    };
    const tick = (now: number) => {
      frame = 0;
      if (stopped || document.hidden) return;
      fit();
      draw.clearRect(0, 0, paintingFrame.width, paintingFrame.height);
      paintAmbience(draw, page.art, (now - start) / 1000);
      frame = requestAnimationFrame(tick);
    };
    const resume = () => {
      if (!stopped && !document.hidden && !frame) frame = requestAnimationFrame(tick);
    };
    fit();
    resume();
    window.addEventListener("resize", fit);
    document.addEventListener("visibilitychange", resume);
    return () => {
      stopped = true;
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("resize", fit);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [page.art, still, failed, src, shown]);

  return (
    <div className="storybook-stage" data-missing={failed || undefined}>
      {src && !failed && <img ref={image} src={src} alt={art.alt} width={paintingFrame.width} height={paintingFrame.height}
        onLoad={() => setShown(true)} onError={() => setFailed(true)} />}
      {src && !failed && !still && <canvas ref={canvas} aria-hidden />}
    </div>
  );
}

/** One illustrated scene. The words stay available if a painting does not arrive. */
export function Storybook({ scene, page, still, large, motion, counts, turn, close, setLarge, setMotion }: {
  scene: Scene; page: number; still: boolean; large: boolean; motion: boolean;
  counts: (now: number) => boolean;
  turn: (next: number) => void;
  close: () => void;
  setLarge: (large: boolean) => void;
  setMotion: (motion: boolean) => void;
}) {
  const current = scene.pages[page], last = page === scene.pages.length - 1;
  const words = useRef<HTMLParagraphElement>(null);
  const act = (go: () => void) => { if (counts(performance.now())) go(); };
  // The same paragraph stays on screen from page to page, so a scrolled page must not carry over.
  useLayoutEffect(() => { if (words.current) words.current.scrollTop = 0; }, [page]);
  return (
    <div className="storybook-page" data-page={page + 1}>
      <Painting page={current} still={still || !motion} />
      <div className="storybook-caption">
        <div className="storybook-tools">
          <p className="storybook-count">{page + 1} of {scene.pages.length}</p>
          <div className="storybook-turn" data-menu-row>
            <MenuAction action="letter-large" aria-pressed={large} aria-label={large ? "Smaller lettering" : "Larger lettering"}
              onClick={() => setLarge(!large)}>Aa</MenuAction>
            {!still && <MenuAction action="letter-motion" aria-pressed={motion} onClick={() => setMotion(!motion)}>
              {motion ? "Still" : "Motion"}
            </MenuAction>}
            <MenuAction action="letter-skip" onClick={() => act(close)}>Skip</MenuAction>
          </div>
        </div>
        <p ref={words} className="storybook-words" id="letter-words" aria-live="polite" aria-atomic="true" data-pencil={current.part === "pencil" || undefined} data-menu-scroll="then-move">
          {/* The letter keeps the rain-damaged name on one line. A narrow page may wrap it rather than lose the end. */}
          {current.text.replaceAll("\u00a0", " ")}{current.signed && <> <b className="storybook-sign">{current.signed}</b></>}
        </p>
        <div className="storybook-turn storybook-actions" data-menu-row>
          {page > 0 && <MenuAction action="letter-back" onClick={() => act(() => turn(page - 1))}>Back</MenuAction>}
          {last
            ? <MenuAction action="letter-done" tone="light" data-menu-default onClick={() => act(close)}>Continue</MenuAction>
            : <MenuAction action="letter-next" tone="light" data-menu-default onClick={() => act(() => turn(page + 1))}>Next</MenuAction>}
        </div>
      </div>
    </div>
  );
}
