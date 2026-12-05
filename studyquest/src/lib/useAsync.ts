"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { errorMessage } from "./utils";

/**
 * Carrega dados assíncronos com estado de loading/erro e função reload.
 * O reload é "silencioso" (mantém os dados atuais na tela até chegar a resposta).
 */
export function useAsync<T>(fn: () => Promise<T>, deps: React.DependencyList) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const fnRef = useRef(fn);
  fnRef.current = fn;
  const reqId = useRef(0);

  const run = useCallback(async (silent: boolean) => {
    const id = ++reqId.current;
    if (!silent) setLoading(true);
    try {
      const result = await fnRef.current();
      if (id === reqId.current) {
        setData(result);
        setError(null);
      }
    } catch (e) {
      if (id === reqId.current) setError(errorMessage(e));
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    run(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  const reload = useCallback(() => run(true), [run]);

  return { data, loading, error, reload, setData };
}
