# Guía rápida de integraciones — JH BARBER

## 1. Pixel de Meta (Facebook / Instagram Ads)
1. Abre [app.js](app.js) y busca `BARBER_CONFIG`.
2. Pega tu ID del Pixel en `metaPixelId`:
   ```js
   metaPixelId: "123456789012345",
   ```
3. Con eso, el formulario cargará el Pixel automáticamente, registrará `PageView` al entrar y disparará el evento `Lead` (con el nombre del servicio y valor en `CLP`) cada vez que alguien toque **"Enviar solicitud por WhatsApp"**.

---

## 2. Parámetros UTM
- Se capturan automáticamente al entrar (`utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term`, `fbclid`) y se guardan en `sessionStorage`.
- Se agregan al final del mensaje de WhatsApp (`📊 *Campaña:* ...`) y también se envían a Google Sheets.

---

## 3. Guardar solicitudes en Google Sheets
1. Crea una hoja nueva en Google Sheets.
2. Ve a **Extensiones → Apps Script**, borra el contenido y pega este código:

```javascript
function doPost(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      "Fecha registro",
      "Nombre",
      "Teléfono",
      "Correo",
      "Servicio",
      "Precio",
      "Estilo referencia",
      "Fecha preferida",
      "Horario",
      "Comentarios",
      "utm_source",
      "utm_medium",
      "utm_campaign",
      "utm_content",
      "utm_term",
      "fbclid",
      "URL"
    ]);
  }

  var data = JSON.parse(e.postData.contents);
  sheet.appendRow([
    data.timestamp || new Date().toISOString(),
    data.fullName || "",
    data.phone || "",
    data.email || "",
    data.service || "",
    data.price || "",
    data.styleRef || "",
    data.preferredDate || "",
    data.schedule || "",
    data.notes || "",
    data.utm_source || "",
    data.utm_medium || "",
    data.utm_campaign || "",
    data.utm_content || "",
    data.utm_term || "",
    data.fbclid || "",
    data.pageUrl || ""
  ]);

  return ContentService
    .createTextOutput(JSON.stringify({ ok: true }))
    .setMimeType(ContentService.MimeType.JSON);
}
```

3. Haz clic en **Implementar → Nueva implementación → Aplicación web**:
   - **Ejecutar como:** Yo
   - **Quién tiene acceso:** Cualquier persona
4. Copia la **URL de la aplicación web** y pégala en [app.js](app.js) dentro de `BARBER_CONFIG.googleSheetsWebhookUrl`.
