/**
 * useVmix
 *
 * Expoe o estado da conexao com o vMix e a acao de testar/consultar status.
 */
import { useState } from "react";
import type { VmixStatus } from "@/types";
import { useStatusContext } from "@/context";

export function useVmix() {
  const { vmixState, vmixStatus, checkVmix } = useStatusContext();
  const [checking, setChecking] = useState(false);

  const test = async (): Promise<VmixStatus> => {
    setChecking(true);
    try {
      return await checkVmix();
    } finally {
      setChecking(false);
    }
  };

  return { vmixState, vmixStatus, checking, test };
}
