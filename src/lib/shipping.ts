// Envíos a todo México.
// Estado actual: envío MANUAL y GRATIS en todo, sin mínimo (decisión del dueño, 2026-12-11).
// Para activar una paquetería real, implementa cotizar() con su API oficial y
// guarda la clave SOLO en variables de entorno del servidor. No inventes cotizaciones ni guías.
export type Carrier = 'manual' | 'estafeta' | 'dhl' | 'fedex';
export type ShippingQuote = { carrier: Carrier; service: string; cost_mxn: number; eta_days?: number; note: string };
export async function cotizar(cpDestino: string, pesoKg: number, subtotal: number): Promise<ShippingQuote[]> {
  if (!/^\d{5}$/.test(cpDestino)) throw new Error('CP inválido');
  void pesoKg; void subtotal;
  return [{ carrier: 'manual', service: 'Envío estándar nacional', cost_mxn: 0, eta_days: 3, note: 'Envío gratis en todo México. Estafeta/DHL/FedEx: pendientes de credenciales.' }];
}
// Ejemplo de integración futura (NO activar sin credenciales):
// - Estafeta: POST https://api.estafeta.com/... con ESTAFETA_API_KEY
// - DHL: POST https://api.dhl.com/... con DHL_API_KEY
// - FedEx: OAuth2 + POST https://apis.fedex.com/rate/v1/rates/quotes con FEDEX_KEY/SECRET
