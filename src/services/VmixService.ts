/**
 * VmixService
 *
 * Integracao com a API HTTP (Web Controller) do vMix.
 *
 * Endpoints usados:
 *  - GET /api                -> status/lista de inputs (XML)
 *  - GET /api/?Function=SetText&Input=<input>&SelectedName=<campo>&Value=<txt>
 *
 * `updateCaption(text)` e a funcao publica principal: roteia o texto para o
 * campo configurado (campo de texto comum ou GT Title) respeitando o input e
 * o nome do campo definidos nas configuracoes.
 */
import type {
  VmixFieldKind,
  VmixInput,
  VmixStatus,
  VmixUpdateResult,
} from "@/types";
import { createLogger } from "@/utils/logger";

const log = createLogger("VmixService");

export interface VmixTarget {
  ip: string;
  port: number;
  input: string;
  field: string;
  fieldKind: VmixFieldKind;
}

export class VmixService {
  private target: VmixTarget;

  constructor(target: VmixTarget) {
    this.target = target;
  }

  /** Atualiza o alvo (chamado quando as configuracoes mudam). */
  setTarget(target: VmixTarget): void {
    this.target = target;
  }

  private baseUrl(): string {
    return `http://${this.target.ip}:${this.target.port}`;
  }

  /** Testa a conexao consultando o endpoint de API do vMix. */
  async testConnection(timeoutMs = 4000): Promise<VmixStatus> {
    return this.getStatus(timeoutMs);
  }

  /** Consulta o status e a lista de inputs do vMix. */
  async getStatus(timeoutMs = 4000): Promise<VmixStatus> {
    const url = `${this.baseUrl()}/api`;
    try {
      const xml = await this.fetchText(url, timeoutMs);
      return this.parseStatus(xml);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      log.warn(`Falha ao consultar vMix: ${message}`);
      return { connected: false, inputs: [], error: message };
    }
  }

  /** Atualiza um campo de texto (SetText) de um input. */
  async setTextField(
    input: string,
    field: string,
    value: string
  ): Promise<VmixUpdateResult> {
    const params = new URLSearchParams({
      Function: "SetText",
      Input: input,
      SelectedName: field,
      Value: value,
    });
    return this.callFunction(params);
  }

  /**
   * Atualiza um campo de um GT Title. No vMix, GT Titles tambem usam SetText
   * com o nome do campo do title (ex.: "Headline.Text").
   */
  async setGtTitle(
    input: string,
    field: string,
    value: string
  ): Promise<VmixUpdateResult> {
    return this.setTextField(input, field, value);
  }

  /**
   * Funcao publica principal: envia o texto da legenda para o alvo configurado.
   */
  async updateCaption(text: string): Promise<VmixUpdateResult> {
    const { input, field, fieldKind } = this.target;
    if (fieldKind === "gt-title") {
      return this.setGtTitle(input, field, text);
    }
    return this.setTextField(input, field, text);
  }

  /** Executa uma funcao da API do vMix via querystring. */
  private async callFunction(params: URLSearchParams): Promise<VmixUpdateResult> {
    const url = `${this.baseUrl()}/api/?${params.toString()}`;
    try {
      await this.fetchText(url, 4000);
      return { success: true };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      log.error(`Falha ao atualizar vMix: ${message}`);
      return { success: false, error: message };
    }
  }

  /** GET com timeout via AbortController. */
  private async fetchText(url: string, timeoutMs: number): Promise<string> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ${res.statusText}`);
      }
      return await res.text();
    } finally {
      clearTimeout(timer);
    }
  }

  /** Faz o parse do XML de status do vMix. */
  private parseStatus(xml: string): VmixStatus {
    const doc = new DOMParser().parseFromString(xml, "application/xml");
    if (doc.querySelector("parsererror")) {
      return { connected: false, inputs: [], error: "Resposta XML invalida do vMix." };
    }

    const root = doc.querySelector("vmix");
    const version = root?.querySelector("version")?.textContent ?? undefined;
    const edition = root?.querySelector("edition")?.textContent ?? undefined;

    const inputs: VmixInput[] = Array.from(doc.querySelectorAll("inputs > input")).map(
      (el) => ({
        number: el.getAttribute("number") ?? "",
        title: el.getAttribute("title") ?? el.textContent ?? "",
        type: el.getAttribute("type") ?? "",
      })
    );

    return { connected: true, version, edition, inputs };
  }
}
