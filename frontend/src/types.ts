// The small part of Home Assistant's `hass` object the panel reads.

export interface HassEntityState {
  entity_id: string;
  state: string;
  attributes: Record<string, unknown>;
}

export interface HassEntityEntry {
  entity_id: string;
  device_id?: string | null;
  platform?: string;
  translation_key?: string | null;
}

export interface HassDevice {
  id: string;
  name?: string | null;
  name_by_user?: string | null;
  model?: string | null;
  config_entries?: string[];
  identifiers?: [string, string][];
}

export interface Hass {
  language?: string;
  config?: { time_zone?: string };
  locale?: { language?: string };
  themes?: { darkMode?: boolean };
  states: Record<string, HassEntityState>;
  entities?: Record<string, HassEntityEntry>;
  devices?: Record<string, HassDevice>;
  formatEntityState?: (state: HassEntityState) => string;
  user?: { is_admin?: boolean };
  fetchWithAuth?: (path: string, init?: Record<string, unknown>) => Promise<Response>;
  callApi?: <T>(method: string, path: string, data?: Record<string, unknown>) => Promise<T>;
  callWS?: <T>(msg: Record<string, unknown>) => Promise<T>;
  connection?: {
    subscribeMessage: <T>(
      callback: (msg: T) => void,
      msg: Record<string, unknown>,
    ) => Promise<() => Promise<void> | void>;
  };
  callService?: (
    domain: string,
    service: string,
    data?: Record<string, unknown>,
  ) => Promise<unknown>;
}
