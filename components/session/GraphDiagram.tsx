"use client";

import { useEffect, useId, useRef, useState } from "react";
import { NODE_LABELS } from "@/lib/agentMeta";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

/** Adds friendly labels to the Mermaid that LangGraph generated from the compiled graph. */
function decorate(code: string) {
  const ids = new Set<string>();
  for (const m of code.matchAll(/([A-Za-z_][\w]*)\s*(?:-\.->|-->)\s*([A-Za-z_][\w]*)/g)) {
    ids.add(m[1]);
    ids.add(m[2]);
  }
  const labels = [...ids].map((id) => {
    if (id === "__start__") return `\t__start__(["▶ start"])`;
    if (id === "__end__") return `\t__end__(["■ end"])`;
    return `\t${id}["${NODE_LABELS[id] ?? id}"]`;
  });
  return `${code.trim()}\n${labels.join("\n")}\n`;
}

const NODE_COLORS = {
  dark: { primaryColor: "#181c2b", primaryTextColor: "#e6e9f2", primaryBorderColor: "#343b52", lineColor: "#7d859e" },
  light: { primaryColor: "#ffffff", primaryTextColor: "#12151f", primaryBorderColor: "#b8bece", lineColor: "#5d6580" },
};

export function GraphDiagram({ code, active = [], visited = [], className }: { code: string; active?: string[]; visited?: string[]; className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [svg, setSvg] = useState<string>("");
  const [failed, setFailed] = useState(false);
  const rawId = useId().replace(/[^a-zA-Z0-9]/g, "");
  const theme = useTheme();

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const mermaid = (await import("mermaid")).default;
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "strict",
          theme: "base",
          themeVariables: {
            background: "transparent",
            ...NODE_COLORS[theme],
            fontFamily: "ui-sans-serif, system-ui, sans-serif",
            fontSize: "13px",
          },
          flowchart: { curve: "basis", nodeSpacing: 28, rankSpacing: 36, padding: 8 },
        });
        const { svg } = await mermaid.render(`mm${rawId}${Date.now()}`, decorate(code));
        if (alive) setSvg(svg);
      } catch (err) {
        console.error("mermaid", err);
        if (alive) setFailed(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, [code, rawId, theme]);

  useEffect(() => {
    const root = host.current;
    if (!root) return;
    root.querySelectorAll<SVGGElement>("g.node").forEach((el) => {
      const name = el.id.match(/flowchart-([A-Za-z_]\w*?)-\d+$/)?.[1];
      el.classList.toggle("is-active", Boolean(name && active.includes(name)));
      el.classList.toggle("was-active", Boolean(name && !active.includes(name) && visited.includes(name)));
    });
  }, [svg, active, visited]);

  if (failed) return <pre className="overflow-auto rounded-lg bg-ink-950 p-3 text-[11px] text-ink-300">{code}</pre>;
  if (!svg) return <div className={cn("flex h-40 items-center justify-center text-xs text-ink-400", className)}>Rendering graph…</div>;
  return <div ref={host} className={cn("mermaid-host flex justify-center", className)} dangerouslySetInnerHTML={{ __html: svg }} />;
}
