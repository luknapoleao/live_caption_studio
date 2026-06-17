/**
 * useCaptionHistory
 *
 * Expoe a legenda atual, o texto em processamento e o historico (ultimas 20).
 */
import { useCaptionContext } from "@/context";

export function useCaptionHistory() {
  const { current, pending, history } = useCaptionContext();
  return { current, pending, history };
}
