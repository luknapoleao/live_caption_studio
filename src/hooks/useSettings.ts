/**
 * useSettings
 *
 * Acesso ergonomico as configuracoes globais e a persistencia.
 */
import { useSettingsContext } from "@/context";

export function useSettings() {
  return useSettingsContext();
}
