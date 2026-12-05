import { useEffect, useRef, useState } from "react";
import "./Motivation.scss";

interface MotivationProps {
  text: string;
  highlight?: string;
}

export const Motivation = ({ text, highlight }: MotivationProps) => {
  const ref = useRef<HTMLParagraphElement>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const onScroll = () => {
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const start = vh * 0.95;
      const end = vh * 0.35;
      const raw = (start - rect.top) / (start - end);
      setProgress(Math.min(1, Math.max(0, raw)));
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const highlightIndex = highlight ? text.indexOf(highlight) : -1;
  const before = highlightIndex >= 0 ? text.slice(0, highlightIndex) : text;
  const word = highlightIndex >= 0 && highlight ? highlight : "";
  const after = highlightIndex >= 0 ? text.slice(highlightIndex + word.length) : "";

  return (
    <section className="motivation">
      <p ref={ref} className="motivation__text" aria-label={text}>
        <span className="motivation__base">
          {before}
          {word}
          {after}
        </span>
        <span
          className="motivation__fill"
          style={{ clipPath: `inset(0 ${(1 - progress) * 100}% 0 0)` }}
          aria-hidden="true"
        >
          {before}
          <span className="motivation__accent">{word}</span>
          {after}
        </span>
      </p>
    </section>
  );
};
