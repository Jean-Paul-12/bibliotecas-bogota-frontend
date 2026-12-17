/**
 * Texto completo de la política de tratamiento de datos personales.
 *
 * Versión 1.0.0 — Vigente desde diciembre de 2026.
 * Conforme a la Ley 1581 de 2012 y el Decreto 1377 de 2013.
 *
 * Este archivo es la fuente de verdad del texto de la política.
 * Cualquier cambio debe incrementar la versión y ser reflejado en GOVERNANCE.md.
 */

export const HABEAS_DATA_VERSION = '1.0.0';

export const HABEAS_DATA_TITULO = 'Política de Tratamiento de Datos Personales';

export const HABEAS_DATA_TEXTO = `
## 1. Responsable del tratamiento

**Red de Bibliotecas Públicas de Bogotá** (entidad ficticia para propósitos de prueba técnica).
- **Contacto:** bibliotecas@bogota.gov.co
- **Dirección:** Calle 12 #4-31, Sede La Candelaria, Bogotá D.C.
- **Teléfono:** +57 (1) 123-4567

---

## 2. Datos personales recolectados

Recolectamos exclusivamente los datos necesarios para prestar el servicio (principio de minimización):

- **Nombre y apellido:** Para personalizar la experiencia del asistente.
- **Correo electrónico:** Como identificador único para iniciar sesión y comunicación.
- **Historial de conversaciones:** Para que el asistente recuerde lo que hemos hablado y haga recomendaciones relevantes.
- **Reservas realizadas:** Para gestionar la disponibilidad de ejemplares.
- **Preferencias literarias:** Géneros y autores consultados, para mejorar las recomendaciones.

**No recolectamos:** documentos de identidad, datos financieros, datos de salud ni datos de categoría especial.

---

## 3. Finalidad del tratamiento

Sus datos se usan exclusivamente para:

1. Identificarle cuando regresa al servicio y mostrarle el contexto de conversaciones previas.
2. Gestionar reservas de libros en las sedes de la red.
3. Generar recomendaciones personalizadas basadas en sus intereses literarios.
4. Mejorar la calidad del servicio mediante análisis estadísticos anónimos.

---

## 4. Derechos del titular (Art. 8, Ley 1581 de 2012)

Usted tiene derecho a:

- **Conocer** los datos que tenemos sobre usted.
- **Actualizar y rectificar** datos inexactos o incompletos.
- **Suprimir** sus datos cuando no sean necesarios para las finalidades del tratamiento. Puede ejercer este derecho desde la opción "Eliminar mis datos" en el perfil.
- **Revocar** la autorización otorgada en cualquier momento.
- **Acceder** gratuitamente a sus datos al menos una vez al mes.

**Para ejercer sus derechos:** Escriba a bibliotecas@bogota.gov.co con asunto "Derechos ARCO". Tiempo de respuesta: **10 días hábiles** para consultas, **15 días hábiles** para reclamos.

---

## 5. Tiempo de retención

Sus datos se conservan por un máximo de **3 años** desde el último acceso al servicio, o hasta que solicite su supresión, lo que ocurra primero.

---

## 6. Medidas de seguridad

Implementamos medidas técnicas y organizativas para proteger sus datos:
- Transmisión cifrada con TLS 1.3.
- Sesión validada en el servidor asociada a su correo.
- Control de acceso por roles (su información solo es accesible para usted y para los sistemas técnicos del servicio).
- Registros de auditoría de accesos.

---

## 7. Transferencia a terceros

Sus datos **no se venden ni se comparten** con terceros con fines comerciales. Únicamente se comparten con los siguientes encargados técnicos, bajo contratos de confidencialidad:

- **OpenAI:** Para procesar el texto de sus mensajes y generar respuestas del asistente. Los mensajes no se usan para entrenar modelos.
- **Supabase:** Para almacenar de forma segura su perfil y conversaciones.

---

## 8. Vigencia

Esta política rige desde el **1 de diciembre de 2026**. Cualquier modificación será notificada por correo electrónico con al menos **30 días de anticipación**.
`.trim();
