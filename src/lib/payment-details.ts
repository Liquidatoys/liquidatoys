// Datos de pago manuales que el dueño pidió mostrar en la tienda.
// Pago en efectivo con QR (Arcus Pay/Tapi Pay) en establecimientos:
// el QR se muestra SOLO después de confirmar el pedido, no en el checkout.
export const QR_PAYMENT_LEGEND = 'Solicita en caja realizar un pago Arcus Pay/Tapi Pay y muestra este código';
export const QR_PAYMENT_IMAGE = '/pago-qr.jpg';
export const QR_PAYMENT_PLACES: { name: string; commission: number }[] = [
  { name: '7-Eleven', commission: 12 },
  { name: 'Walmart Express', commission: 10 },
  { name: 'Walmart', commission: 10 },
  { name: 'Bodega Aurrera', commission: 10 },
];
// Métodos anteriores (ya no se ofrecen): se conservan solo para que los
// pedidos viejos pendientes sigan mostrando sus datos en /pedido.
export const TRANSFER_BANK = 'Inbursa';
export const TRANSFER_CLABE = '036260711803957699';
export const CASH_ACCOUNT_NAME = 'Claro Pay Inbursa';
export const CASH_ACCOUNT = '71180395769';
export const CASH_PLACES = ['Bodega Aurrera', 'Walmart Express', 'Walmart'];
