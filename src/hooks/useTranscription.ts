/**
 * useTranscription
 *
 * Expoe o estado do servico de transcricao (IA) e se a API key esta presente.
 */
import { useStatusContext, useSettingsContext } from "@/context";

export function useTranscription() {
  const { transcriptionState } = useStatusContext();
  const { apiKey, settings } = useSettingsContext();

  return {
    transcriptionState,
    model: settings.model,
    language: settings.language,
    hasApiKey: apiKey.trim().length > 0,
  };
}
