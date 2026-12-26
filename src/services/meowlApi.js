const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'https://api.niklan.org'
).replace(/\/+$/, '');

const OFFLINE_STATUS_CODES = new Set([502, 503, 504, 520, 521, 522, 523, 524, 530]);

export class MeowlApiError extends Error {
  constructor(message, { status = 0, code = 'UNKNOWN', retryAfter = null, data = null } = {}) {
    super(message);
    this.name = 'MeowlApiError';
    this.status = status;
    this.code = code;
    this.retryAfter = retryAfter;
    this.data = data;
  }
}

const requestMeowlApi = async (
  path,
  { method = 'GET', accessToken, body, requireAuth = true } = {}
) => {
  if (requireAuth && !accessToken) {
    throw new MeowlApiError('Tu sesión expiró. Inicia sesión nuevamente.', {
      status: 401,
      code: 'UNAUTHORIZED',
    });
  }

  const headers = {
    Accept: 'application/json',
  };

  if (requireAuth && accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new MeowlApiError('Servidor de Meowl fuera de línea por el momento.', {
      status: 0,
      code: 'SERVER_OFFLINE',
    });
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    // Respuesta sin cuerpo JSON (ej. página HTML de Cloudflare cuando el túnel está apagado)
  }

  if (OFFLINE_STATUS_CODES.has(response.status)) {
    throw new MeowlApiError('Servidor de Meowl fuera de línea por el momento.', {
      status: response.status,
      code: 'SERVER_OFFLINE',
      data,
    });
  }

  if (response.status === 401) {
    throw new MeowlApiError(
      data?.error || data?.mensaje || 'Tu sesión expiró. Inicia sesión nuevamente.',
      { status: 401, code: 'UNAUTHORIZED', data }
    );
  }

  if (response.status === 409) {
    throw new MeowlApiError(
      data?.error ||
        data?.mensaje ||
        'No se pudo completar la operación por un conflicto en el estado de la cuenta.',
      { status: 409, code: 'CONFLICT', data }
    );
  }

  if (response.status === 422) {
    throw new MeowlApiError(
      data?.error ||
        data?.mensaje ||
        'La partida no pudo validarse en el servidor. Intenta iniciar una nueva partida.',
      { status: 422, code: 'VALIDATION_ERROR', data }
    );
  }

  if (response.status === 429) {
    const retryAfterHeader = response.headers.get('Retry-After');
    const retryAfter = retryAfterHeader ? parseInt(retryAfterHeader, 10) : null;
    throw new MeowlApiError(
      data?.error ||
        data?.mensaje ||
        'Demasiadas solicitudes seguidas. Espera unos segundos antes de volver a intentar.',
      { status: 429, code: 'RATE_LIMITED', retryAfter, data }
    );
  }

  if (!response.ok) {
    throw new MeowlApiError(
      data?.error || data?.mensaje || `No se pudo completar la solicitud (${response.status}).`,
      { status: response.status, code: 'SERVER_ERROR', data }
    );
  }

  return data;
};

export const getVinculacionEstado = (accessToken) =>
  requestMeowlApi('/api/vincular/estado', { method: 'GET', accessToken });

export const generarCodigoVinculacion = (accessToken) =>
  requestMeowlApi('/api/vincular/generar', { method: 'POST', accessToken });

export const getMeowlPerfil = (accessToken) =>
  requestMeowlApi('/api/meowl/perfil', { method: 'GET', accessToken });

export const guardarPasswordSeguridad = (accessToken, password) =>
  requestMeowlApi('/api/meowl/seguridad/password', {
    method: 'POST',
    accessToken,
    body: { password },
  });

export const generarCodigoRelevo = (accessToken) =>
  requestMeowlApi('/api/meowl/vincular/relevo', {
    method: 'POST',
    accessToken,
  });

export const recuperarCuenta = (accessToken, { identificador, password }) =>
  requestMeowlApi('/api/meowl/recuperar', {
    method: 'POST',
    accessToken,
    body: { identificador, password },
  });

export const getMeowlCatalogos = () =>
  requestMeowlApi('/api/meowl/catalogos', {
    method: 'GET',
    requireAuth: false,
  });

export const getMeowlHealth = async () => {
  const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const data = await requestMeowlApi('/api/health', {
    method: 'GET',
    requireAuth: false,
  });
  const endedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const latencyMs = Math.max(1, Math.round(endedAt - startedAt));
  return { ok: true, latencyMs, data };
};

// Bloque 5.0 — Meowl 2D (Anti-Cheat & Ranking)
export const getJuegoEstado = (accessToken = null, modo = 'alpha_arcade') => {
  const query = encodeURIComponent(modo || 'alpha_arcade');
  return requestMeowlApi(`/api/meowl/juego/estado?modo=${query}`, {
    method: 'GET',
    accessToken: accessToken || undefined,
    requireAuth: Boolean(accessToken),
  });
};

export const iniciarJuego = (accessToken, modo = 'alpha_arcade') =>
  requestMeowlApi('/api/meowl/juego/iniciar', {
    method: 'POST',
    accessToken,
    body: { modo },
  });

export const finalizarJuego = (accessToken, payload) =>
  requestMeowlApi('/api/meowl/juego/finalizar', {
    method: 'POST',
    accessToken,
    body: payload,
  });

// Fase 1A — Callejón del Mercado Negro (Comercio y Crafteo en vivo)
export const getMercadoEstado = (accessToken) =>
  requestMeowlApi('/api/meowl/mercado/estado', {
    method: 'GET',
    accessToken,
  });

export const comprarMercado = (accessToken, item_id, cantidad) =>
  requestMeowlApi('/api/meowl/mercado/comprar', {
    method: 'POST',
    accessToken,
    body: { item_id, cantidad },
  });

export const venderMercado = (accessToken, item, cantidad) =>
  requestMeowlApi('/api/meowl/mercado/vender', {
    method: 'POST',
    accessToken,
    body: { item, cantidad },
  });

export const venderOroMercado = (accessToken, cantidad) =>
  requestMeowlApi('/api/meowl/mercado/vender-oro', {
    method: 'POST',
    accessToken,
    body: { cantidad },
  });

export const craftearMercado = (accessToken, receta) =>
  requestMeowlApi('/api/meowl/mercado/craftear', {
    method: 'POST',
    accessToken,
    body: { receta },
  });
