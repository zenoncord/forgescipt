import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "@shared/routes";
import type { ScriptLanguage } from "@shared/schema";
import { z } from "zod";

type ThinkingLevel = "standard" | "flash-thinking";

type StreamState = {
  text: string;
  done: boolean;
  error: string | null;
  startedAt: number | null;
};

function safeJsonParse(value: string): unknown {
  try {
    return JSON.parse(value);
  } catch (e) {
    return null;
  }
}

function buildQuery(params: Record<string, string>) {
  const usp = new URLSearchParams(params);
  return usp.toString();
}

export function useGenerateStream(input: {
  prompt: string;
  language: ScriptLanguage;
  temperature: number;
  thinkingLevel: ThinkingLevel;
} | null) {
  const [state, setState] = useState<StreamState>({
    text: "",
    done: false,
    error: null,
    startedAt: null,
  });

  const inputKey = useMemo(() => (input ? JSON.stringify(input) : "null"), [input]);
  const esRef = useRef<EventSource | null>(null);

  useEffect(() => {
    if (!input) return;

    // Validate query input against shared schema (coerce already in schema)
    const validated = api.ai.generate.input.parse(input);

    setState({ text: "", done: false, error: null, startedAt: Date.now() });

    const query = buildQuery({
      prompt: validated.prompt,
      language: validated.language,
      temperature: String(validated.temperature),
      thinkingLevel: validated.thinkingLevel,
    });

    const url = `${api.ai.generate.path}?${query}`;
    const es = new EventSource(url, { withCredentials: true } as any);
    esRef.current = es;

    const onMessage = (e: MessageEvent) => {
      const data = safeJsonParse(e.data);
      if (!data || typeof data !== "object") return;

      const anyData = data as any;

      if (anyData.type === "error") {
        setState((prev) => ({ ...prev, error: anyData.error ?? "Stream error", done: true }));
        es.close();
        return;
      }
      if (anyData.type === "done" || anyData.done === true) {
        setState((prev) => ({ ...prev, done: true }));
        es.close();
        return;
      }
      if (anyData.type === "data" && typeof anyData.content === "string") {
        setState((prev) => ({ ...prev, text: (prev.text || "") + anyData.content }));
        return;
      }

      // Some servers stream as {content} without type
      if (typeof anyData.content === "string") {
        setState((prev) => ({ ...prev, text: (prev.text || "") + anyData.content }));
      }
    };

    const onError = () => {
      setState((prev) => ({
        ...prev,
        error: prev.error ?? "Connection lost. Please retry.",
        done: true,
      }));
      es.close();
    };

    es.addEventListener("message", onMessage as any);
    es.addEventListener("error", onError as any);

    return () => {
      es.removeEventListener("message", onMessage as any);
      es.removeEventListener("error", onError as any);
      es.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inputKey]);

  const stop = () => {
    esRef.current?.close();
    setState((prev) => ({ ...prev, done: true }));
  };

  return { ...state, stop };
}

export function useRefineStream(input: {
  scriptId: number;
  prompt: string;
  temperature: number;
  thinkingLevel: ThinkingLevel;
} | null) {
  const [state, setState] = useState<StreamState>({
    text: "",
    done: false,
    error: null,
    startedAt: null,
  });

  const inputKey = useMemo(() => (input ? JSON.stringify(input) : "null"), [input]);
  const esRef = useRef<EventSource | null>(null);

  useEffect(() => {
    if (!input) return;

    const validated = api.ai.refine.input.parse(input);

    setState({ text: "", done: false, error: null, startedAt: Date.now() });

    const query = buildQuery({
      scriptId: String(validated.scriptId),
      prompt: validated.prompt,
      temperature: String(validated.temperature),
      thinkingLevel: validated.thinkingLevel,
    });

    const url = `${api.ai.refine.path}?${query}`;
    const es = new EventSource(url, { withCredentials: true } as any);
    esRef.current = es;

    const onMessage = (e: MessageEvent) => {
      const data = safeJsonParse(e.data);
      if (!data || typeof data !== "object") return;

      const anyData = data as any;

      if (anyData.type === "error") {
        setState((prev) => ({ ...prev, error: anyData.error ?? "Stream error", done: true }));
        es.close();
        return;
      }
      if (anyData.type === "done" || anyData.done === true) {
        setState((prev) => ({ ...prev, done: true }));
        es.close();
        return;
      }
      if (anyData.type === "data" && typeof anyData.content === "string") {
        setState((prev) => ({ ...prev, text: (prev.text || "") + anyData.content }));
        return;
      }
      if (typeof anyData.content === "string") {
        setState((prev) => ({ ...prev, text: (prev.text || "") + anyData.content }));
      }
    };

    const onError = () => {
      setState((prev) => ({
        ...prev,
        error: prev.error ?? "Connection lost. Please retry.",
        done: true,
      }));
      es.close();
    };

    es.addEventListener("message", onMessage as any);
    es.addEventListener("error", onError as any);

    return () => {
      es.removeEventListener("message", onMessage as any);
      es.removeEventListener("error", onError as any);
      es.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inputKey]);

  const stop = () => {
    esRef.current?.close();
    setState((prev) => ({ ...prev, done: true }));
  };

  return { ...state, stop };
}
