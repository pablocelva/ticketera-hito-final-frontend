# Pasarela de Pagos · Webpay Plus (Frontend Angular)

[← Volver al README](../README.md)

## 1. Flujo en Angular 21 LTS

El frontend implementa el flujo oficial de **Webpay Plus REST v1.2** sin manipular datos sensibles de tarjetas (**PCI-DSS**):

1. **`BookingFormComponent`:** al presionar **Pagar con Webpay**, valida el formulario reactivo y llama a `PaymentService.initPayment(...)` enviando `returnUrl = window.location.origin + '/payment/return'`.
2. **Redirección oficial (`PaymentService.redirectToWebpay`):** crea dinámicamente un `<form method="POST" action="{redirectUrl}">` con `<input type="hidden" name="token_ws" value="{token}">` y lo envía hacia el portal de Transbank.
3. **Retorno (`/payment/return` — `PaymentReturnComponent`, lazy-loaded):**
   - Si recibe `token_ws` → llama a `POST /api/v1/payments/confirm` y muestra el comprobante (`buyOrder`, monto CLP, código de autorización, últimos 4 dígitos de tarjeta y botón directo a `/profile`).
   - Si recibe `TBK_TOKEN` (usuario anuló en Webpay) → llama a `POST /api/v1/payments/abort` y muestra estado **Pago Anulado**.

---

## 2. Contratos Consumidos (`/api/v1/payments`)

| Endpoint | Uso en Frontend |
| :--- | :--- |
| `POST /api/v1/payments/init` | Inicia la transacción y devuelve `{ token, redirectUrl, buyOrder, amount }` |
| `POST /api/v1/payments/confirm` | Confirma el pago de forma idempotente y emite las entradas |
| `POST /api/v1/payments/abort` | Registra la cancelación del usuario (`TBK_TOKEN`) |

---

## 3. Tarjetas de Prueba (Transbank Webpay Plus Sandbox)

Con el backend corriendo en `dev` (Sandbox de Transbank), puedes probar todos los escenarios usando estas tarjetas oficiales:

| Tipo | Número de Tarjeta | Fecha Exp. | CVV | RUT | Clave / Resultado |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Crédito (Visa)** | `4051 8856 0044 6623` | `12/28` (cualquier futura) | `123` | `11.111.111-1` | Aprobada (elige **Aceptar**) |
| **Crédito (Mastercard)** | `5189 9356 0044 6623` | `12/28` | `123` | `11.111.111-1` | Aprobada |
| **Débito (Redcompra)** | `5189 9300 0000 0004` | `12/28` | `123` | `11.111.111-1` | Clave banco: `123` → Aprobada |
| **Prepago** | `4507 9900 0000 4905` | `12/28` | `123` | `11.111.111-1` | Aprobada |
| **Rechazada** | Cualquiera de las anteriores | `12/28` | `123` | `11.111.111-1` | En pantalla de autenticación elige **Rechazar** |
| **Anulada por usuario** | — | — | — | — | Clic en **Anular y volver al comercio** (`TBK_TOKEN`) |
