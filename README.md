# LOLA

LOLA es una plataforma de financiación colectiva orientada al sector ganadero. Permite lanzar memecoins vinculadas a campañas en Solana, publicar una ficha para cada token y recibir aportes desde una billetera Phantom cuando la campaña está habilitada.

## Ventajas de usar LOLA

- **Menos pasos para poner en marcha una campaña.** El asistente reúne el nombre y símbolo del token, su oferta total, la meta, el umbral mínimo y el plazo. Las plantillas permiten reutilizar la configuración entre lanzamientos.
- **Avance visible para todos.** Cada ficha pública muestra el monto recaudado frente a la meta, el porcentaje de avance y el número de titulares. El equipo puede compartir un enlace directo para que cualquier persona consulte esos datos sin iniciar sesión.
- **Aportes con confirmación verificable.** El participante autoriza la operación desde Phantom. LOLA comprueba la confirmación en Solana y guarda la firma de la transacción junto al aporte para poder consultarla después.
- **Seguimiento desde el panel.** Los operadores pueden identificar qué campañas siguen en borrador, cuáles reciben aportes y cuáles están pendientes de una garantía o liquidación. En **Mis inversiones**, cada participante consulta el historial y el estado de los aportes asociados a la billetera que conecta.

## Cómo funciona

1. **Configurar y lanzar.** Desde el panel, el operador crea el proyecto y su campaña, define los parámetros de financiación y puede emitir el token en Solana. Para activar la campaña, la API comprueba las condiciones de lanzamiento, incluido el depósito de la garantía cuando corresponde.
2. **Participar.** Desde la ficha `/meme/<símbolo>`, el participante conecta Phantom e indica el monto. La API prepara la transacción, la billetera la firma y la web la envía a Solana. Tras verificar la confirmación, la API registra el aporte para el seguimiento de la campaña.
3. **Cerrar y liquidar.** El programa `cattle_platform` registra el estado de la campaña y aplica las reglas de recepción de aportes y cierre. El programa incluye operaciones de liquidación, reclamación y reembolso según el estado y las condiciones de la campaña.

El panel también incluye registro, confirmación de correo, recuperación de contraseña y revisión de solicitudes de verificación de identidad por usuarios con permisos de administración.

| Componente | Responsabilidad |
| --- | --- |
| [`admin/`](admin/) · Next.js | Panel de operaciones y área de participantes. |
| [`web/`](web/) · Next.js | Catálogo y fichas públicas de memecoins con el flujo de aporte. |
| [`backend/`](backend/) · LoopBack 4 y PostgreSQL | API REST, cuentas, metadatos, registro de operaciones y comunicación con Solana. |
| [`solana/`](solana/) · Anchor y Rust | Programa que registra campañas y posiciones y ejecuta sus reglas en Solana. |

## Ejecutar LOLA en local

Con Docker y Docker Compose 2.24 o posterior, ejecuta estos comandos desde la raíz del repositorio.

```sh
docker compose up -d --build
docker compose -f docker-compose.admin.yml up -d --build admin web
```

| Servicio | Dirección local |
| --- | --- |
| Panel y registro | [localhost:3000/register](http://localhost:3000/register) |
| Catálogo público | [localhost:3001](http://localhost:3001/) |
| Explorador de la API | [localhost:5011/explorer](http://localhost:5011/explorer/) |
| Bandeja de correo Mailpit | [localhost:8025](http://localhost:8025/) |

### Primera prueba

1. Registra una cuenta con un correo ficticio, abre el mensaje capturado en Mailpit y confirma la dirección. Inicia sesión y prueba **Olvidé mi contraseña** para comprobar el correo de recuperación.
2. Abre el catálogo público o consulta `GET /public/meme-tokens` desde el explorador. El catálogo puede estar vacío en una base recién creada.
3. Para probar la administración, registra y confirma `admin@example.com`, cambia su rol en la base local con el siguiente comando y vuelve a iniciar sesión. El catálogo de países se carga al crear una base local vacía. Si pruebas la revisión de identidad, usa documentos ficticios.

```sh
docker compose exec postgres psql -U postgres -d potosi -c 'UPDATE "user" SET role = $$ADM$$ WHERE email = $$admin@example.com$$'
```

### Solana y correo

El entorno Docker apunta a Solana Devnet. Para probar aportes se requiere un programa configurado en esa red, una campaña activa con el token de pago definido, una billetera Phantom con saldo de prueba y `SOLANA_AUTHORITY_SECRET_KEY` en `backend/.env.docker.secrets`. Consulta la configuración de Solana y las opciones de recarga en caliente en la [guía de puesta en marcha](SETUP.md).

Compose usa Mailpit como servidor SMTP. El inicio de sesión con Google requiere un cliente OAuth de desarrollo y su callback autorizado en el backend. Para probar el envío real con Gmail, configura `MAIL_TRANSPORT=gmail`, `SENDER_EMAIL`, `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET` y `GMAIL_REFRESH_TOKEN` en `backend/.env.docker.secrets`. El token de renovación necesita el permiso `gmail.send`. El archivo de secretos queda fuera de Git y de la imagen Docker.

PostgreSQL y los archivos subidos persisten en volúmenes Docker. `docker compose down -v` elimina ambos volúmenes y sus datos. La base local conserva el nombre `potosi` por compatibilidad con instalaciones existentes. Si importas una base con referencias a S3, también tendrás que migrar los archivos originales.
