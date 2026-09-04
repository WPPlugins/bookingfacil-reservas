<?php
/**
 * Módulo de Pre-Check-in Online (Huéspedes)
 * Permite a los huéspedes cargar los datos de todos los ocupantes antes de su llegada (Ley 18.828).
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

/**
 * Escucha la URL con parámetro ?wbf_precheckin=TOKEN y renderiza la pantalla dedicada.
 */
function booking_facil_precheckin_template_redirect() {
    if ( ! isset( $_GET['wbf_precheckin'] ) ) {
        return;
    }

    $token = sanitize_text_field( wp_unslash( $_GET['wbf_precheckin'] ) );
    if ( empty( $token ) || ! preg_match( '/^[a-zA-Z0-9_\-]+$/', $token ) ) {
        wp_die( esc_html__( 'Enlace de pre-check-in inválido.', 'bookingfacil-reservas' ), 400 );
    }

    $ajax_url = admin_url( 'admin-ajax.php' );
    $nonce    = wp_create_nonce( 'booking_facil_proxy_nonce' );

    // Enviar encabezados HTTP limpios
    status_header( 200 );
    nocache_headers();
    ?>
<!DOCTYPE html>
<html lang="<?php echo esc_attr( get_locale() ); ?>">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?php esc_html_e( 'Pre-Check-in Online | Registro de Pasajeros', 'bookingfacil-reservas' ); ?></title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <style>
        :root {
            --bg-main: #09090b;
            --bg-card: #18181b;
            --bg-card-sub: #27272a;
            --border-color: rgba(255, 255, 255, 0.1);
            --primary: #00b4b9;
            --primary-hover: #00969b;
            --primary-glow: rgba(0, 180, 185, 0.2);
            --text-main: #fafafa;
            --text-muted: #a1a1aa;
            --success: #22c55e;
            --danger: #ef4444;
            --radius: 12px;
        }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
            font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
            background-color: var(--bg-main);
            color: var(--text-main);
            line-height: 1.5;
            min-height: 100vh;
            padding: 24px 16px 48px;
            display: flex;
            flex-direction: column;
            align-items: center;
        }
        .wbf-container {
            width: 100%;
            max-width: 680px;
        }
        .wbf-header {
            text-align: center;
            margin-bottom: 24px;
        }
        .wbf-badge {
            display: inline-block;
            background: var(--primary-glow);
            color: var(--primary);
            font-size: 12px;
            font-weight: 700;
            padding: 4px 12px;
            border-radius: 9999px;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin-bottom: 8px;
            border: 1px solid rgba(0, 180, 185, 0.3);
        }
        .wbf-header h1 {
            font-size: 24px;
            font-weight: 800;
            margin-bottom: 6px;
        }
        .wbf-header p {
            color: var(--text-muted);
            font-size: 14px;
        }
        .wbf-card {
            background: var(--bg-card);
            border: 1px solid var(--border-color);
            border-radius: var(--radius);
            padding: 20px;
            margin-bottom: 20px;
        }
        .wbf-res-summary {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 12px;
            background: var(--bg-card-sub);
            border-radius: 8px;
            padding: 14px;
            margin-bottom: 16px;
        }
        .wbf-summary-item {
            font-size: 13px;
        }
        .wbf-summary-item span {
            display: block;
            color: var(--text-muted);
            font-size: 11px;
            text-transform: uppercase;
        }
        .wbf-summary-item strong {
            color: var(--text-main);
            font-size: 14px;
        }
        .wbf-legal-note {
            background: rgba(245, 158, 11, 0.1);
            border-left: 3px solid #f59e0b;
            padding: 10px 14px;
            border-radius: 6px;
            font-size: 12px;
            color: #fbbf24;
            margin-bottom: 20px;
            line-height: 1.4;
        }
        .wbf-occ-card {
            background: var(--bg-card-sub);
            border: 1px solid var(--border-color);
            border-radius: 10px;
            padding: 16px;
            margin-bottom: 16px;
            position: relative;
        }
        .wbf-occ-card-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 14px;
            padding-bottom: 10px;
            border-bottom: 1px solid var(--border-color);
        }
        .wbf-occ-title {
            font-size: 14px;
            font-weight: 700;
            color: var(--primary);
            display: flex;
            align-items: center;
            gap: 6px;
        }
        .wbf-remove-btn {
            background: transparent;
            border: none;
            color: var(--danger);
            cursor: pointer;
            font-size: 13px;
            font-weight: 600;
        }
        .wbf-form-row {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 12px;
            margin-bottom: 12px;
        }
        @media (max-width: 540px) {
            .wbf-form-row { grid-template-columns: 1fr; }
            .wbf-res-summary { grid-template-columns: 1fr; }
        }
        .wbf-group {
            display: flex;
            flex-direction: column;
            gap: 4px;
        }
        .wbf-group label {
            font-size: 12px;
            font-weight: 600;
            color: var(--text-muted);
        }
        .wbf-group input, .wbf-group select {
            background: var(--bg-main);
            border: 1px solid var(--border-color);
            color: var(--text-main);
            border-radius: 6px;
            padding: 9px 12px;
            font-size: 14px;
            font-family: inherit;
            outline: none;
            transition: border-color 0.2s;
        }
        .wbf-group input:focus, .wbf-group select:focus {
            border-color: var(--primary);
        }
        .wbf-checkbox-wrap {
            display: flex;
            align-items: center;
            gap: 8px;
            font-size: 13px;
            margin-top: 4px;
            cursor: pointer;
        }
        .wbf-checkbox-wrap input {
            accent-color: var(--primary);
            width: 16px;
            height: 16px;
        }
        .wbf-btn-add {
            width: 100%;
            background: transparent;
            border: 1px dashed var(--primary);
            color: var(--primary);
            padding: 12px;
            border-radius: 8px;
            font-weight: 600;
            cursor: pointer;
            margin-bottom: 24px;
            font-size: 14px;
            transition: background 0.2s;
        }
        .wbf-btn-add:hover {
            background: var(--primary-glow);
        }
        .wbf-btn-submit {
            width: 100%;
            background: var(--primary);
            color: #000;
            border: none;
            padding: 14px;
            border-radius: 8px;
            font-weight: 700;
            font-size: 16px;
            cursor: pointer;
            transition: opacity 0.2s;
        }
        .wbf-btn-submit:hover {
            background: var(--primary-hover);
        }
        .wbf-feedback {
            padding: 12px;
            border-radius: 8px;
            margin-bottom: 16px;
            font-size: 13px;
            display: none;
        }
        .wbf-feedback.error {
            background: rgba(239, 68, 68, 0.15);
            border: 1px solid var(--danger);
            color: #fca5a5;
            display: block;
        }
        .wbf-feedback.success {
            background: rgba(34, 197, 94, 0.15);
            border: 1px solid var(--success);
            color: #86efac;
            display: block;
        }
        .wbf-success-view {
            text-align: center;
            padding: 30px 10px;
            display: none;
        }
        .wbf-success-icon {
            font-size: 48px;
            margin-bottom: 16px;
        }
        .wbf-spinner {
            display: inline-block;
            width: 14px;
            height: 14px;
            border: 2px solid rgba(0,0,0,0.3);
            border-top-color: #000;
            border-radius: 50%;
            animation: spin 0.8s linear infinite;
            vertical-align: middle;
            margin-left: 6px;
        }
        @keyframes spin { to { transform: rotate(360deg); } }
        .wbf-loading-card {
            text-align: center;
            padding: 40px;
        }
        .wbf-hidden {
            display: none;
        }
        .wbf-muted-text {
            color: var(--text-muted);
        }
        .wbf-success-title {
            font-size: 22px;
            margin-bottom: 8px;
            color: var(--success);
        }
        .wbf-success-text {
            color: var(--text-muted);
            font-size: 14px;
            margin-bottom: 20px;
        }
        .wbf-instructions-box {
            background: var(--bg-card-sub);
            padding: 16px;
            border-radius: 8px;
            text-align: left;
            font-size: 13px;
            line-height: 1.6;
            border: 1px solid var(--border-color);
        }
        .wbf-instructions-title {
            color: var(--primary);
            display: block;
            margin-bottom: 6px;
        }
        .wbf-error-text {
            color: var(--danger);
            font-weight: bold;
        }
        .wbf-primary-badge {
            background: var(--primary-glow);
            color: var(--primary);
            font-size: 11px;
            padding: 2px 6px;
            border-radius: 4px;
        }
        .wbf-doc-grid {
            display: grid;
            grid-template-columns: 100px 1fr;
            gap: 8px;
        }
        .wbf-form-row-centered {
            align-items: center;
        }
    </style>
</head>
<body>
    <div class="wbf-container">
        <div class="wbf-header">
            <span class="wbf-badge"><?php esc_html_e( 'Check-in Digital', 'bookingfacil-reservas' ); ?></span>
            <h1 id="wbf-prop-name"><?php esc_html_e( 'Registro de Pasajeros', 'bookingfacil-reservas' ); ?></h1>
            <p><?php esc_html_e( 'Completa los datos de todos los acompañantes para agilizar tu ingreso.', 'bookingfacil-reservas' ); ?></p>
        </div>

        <div id="wbf-loading-card" class="wbf-card wbf-loading-card">
            <p class="wbf-muted-text"><?php esc_html_e( 'Cargando información de tu reserva...', 'bookingfacil-reservas' ); ?></p>
        </div>

        <div id="wbf-main-form-card" class="wbf-card" style="display: none;">
            <div class="wbf-res-summary">
                <div class="wbf-summary-item">
                    <span><?php esc_html_e( 'Alojamiento', 'bookingfacil-reservas' ); ?></span>
                    <strong id="wbf-summary-unit">-</strong>
                </div>
                <div class="wbf-summary-item">
                    <span><?php esc_html_e( 'Titular de Reserva', 'bookingfacil-reservas' ); ?></span>
                    <strong id="wbf-summary-guest">-</strong>
                </div>
                <div class="wbf-summary-item">
                    <span><?php esc_html_e( 'Check-in (Entrada)', 'bookingfacil-reservas' ); ?></span>
                    <strong id="wbf-summary-checkin">-</strong>
                </div>
                <div class="wbf-summary-item">
                    <span><?php esc_html_e( 'Check-out (Salida)', 'bookingfacil-reservas' ); ?></span>
                    <strong id="wbf-summary-checkout">-</strong>
                </div>
            </div>

            <div class="wbf-legal-note">
                ⚖️ <strong><?php esc_html_e( 'Requerimiento Legal (Ley N.º 18.828):', 'bookingfacil-reservas' ); ?></strong>
                <?php esc_html_e( 'Por normativa nacional de hotelería y seguridad ciudadana, es obligatorio registrar con documento a todas las personas que pernocten en el establecimiento.', 'bookingfacil-reservas' ); ?>
            </div>

            <div id="wbf-feedback" class="wbf-feedback"></div>

            <form id="wbf-precheckin-form">
                <div id="wbf-occupants-list"></div>

                <button type="button" id="wbf-btn-add-occ" class="wbf-btn-add">
                    ➕ <?php esc_html_e( 'Agregar otro acompañante / ocupante', 'bookingfacil-reservas' ); ?>
                </button>

                <button type="submit" id="wbf-btn-submit" class="wbf-btn-submit">
                    💾 <?php esc_html_e( 'Confirmar y Guardar Pasajeros', 'bookingfacil-reservas' ); ?>
                </button>
            </form>
        </div>

        <div id="wbf-success-view" class="wbf-card wbf-success-view" style="display: none;">
            <div class="wbf-success-icon">🎉</div>
            <h2 class="wbf-success-title"><?php esc_html_e( '¡Pre-Check-in Completado con Éxito!', 'bookingfacil-reservas' ); ?></h2>
            <p class="wbf-success-text">
                <?php esc_html_e( 'Los datos de todos los ocupantes han sido registrados correctamente en el Libro de Pasajeros. A tu llegada, solo necesitarás presentar tus documentos para ingresar sin demoras.', 'bookingfacil-reservas' ); ?>
            </p>
            <div id="wbf-instructions-box" class="wbf-instructions-box" style="display: none;">
                <strong class="wbf-instructions-title">📍 <?php esc_html_e( 'Instrucciones de Llegada:', 'bookingfacil-reservas' ); ?></strong>
                <p id="wbf-instructions-text"></p>
            </div>
        </div>
    </div>

    <script>
    (function() {
        const token = <?php echo wp_json_encode( $token ); ?>;
        const ajaxUrl = <?php echo wp_json_encode( $ajax_url ); ?>;
        const nonce = <?php echo wp_json_encode( $nonce ); ?>;

        let occupants = [];

        function escapeHtml(str) {
            if (!str) return '';
            return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
        }

        function loadPrecheckinData() {
            const loadingCard = document.getElementById('wbf-loading-card');
            const mainCard = document.getElementById('wbf-main-form-card');

            console.log('[Booking Fácil Pre-Checkin] Consultando pre-checkin con token:', token);

            fetch(ajaxUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: new URLSearchParams({
                    action: 'booking_facil_proxy',
                    _wpnonce: nonce,
                    endpoint: `public/precheckin/${token}`,
                    method: 'GET'
                })
            })
            .then(res => res.json())
            .then(data => {
                console.log('[Booking Fácil Pre-Checkin] Respuesta del servidor:', data);
                if (!data.success || !data.booking) {
                    console.error('[Booking Fácil Pre-Checkin] No se encontró la reserva o token vencido:', data);
                    loadingCard.innerHTML = '<p class="wbf-error-text">' + escapeHtml(data.message || 'El enlace de pre-check-in no es válido o ha expirado.') + '</p>';
                    return;
                }

                const b = data.booking;
                loadingCard.style.display = 'none';
                loadingCard.classList.add('wbf-hidden');

                mainCard.classList.remove('wbf-hidden');
                mainCard.style.display = 'block';

                document.getElementById('wbf-prop-name').textContent = b.property_name || 'Registro de Pasajeros';
                document.getElementById('wbf-summary-unit').textContent = b.unit_name || 'Unidad';
                document.getElementById('wbf-summary-guest').textContent = b.guest_name || '-';
                document.getElementById('wbf-summary-checkin').textContent = b.checkin || '-';
                document.getElementById('wbf-summary-checkout').textContent = b.checkout || '-';

                if (b.checkin_instructions) {
                    const instBox = document.getElementById('wbf-instructions-box');
                    const instText = document.getElementById('wbf-instructions-text');
                    instText.textContent = b.checkin_instructions;
                    instBox.classList.remove('wbf-hidden');
                    instBox.style.display = 'block';
                }

                // Cargar ocupantes existentes o crear por defecto
                if (b.guests && b.guests.length > 0) {
                    occupants = b.guests.map(g => ({
                        fullName: g.fullName || g.full_name || '',
                        documentType: g.documentType || g.document_type || 'DNI',
                        documentNumber: g.documentNumber || g.document_number || '',
                        nationality: g.nationality || 'Argentina',
                        residenceAddress: g.residenceAddress || g.residence_address || '',
                        originCity: g.originCity || g.origin_city || '',
                        destinationCity: g.destinationCity || g.destination_city || '',
                        isMinor: !!g.isMinor || !!g.is_minor,
                        relationship: g.relationship || '',
                        notes: g.notes || ''
                    }));
                } else {
                    // Inicializar con el titular de la reserva
                    occupants = [{
                        fullName: b.guest_name || '',
                        documentType: 'DNI',
                        documentNumber: '',
                        nationality: 'Argentina',
                        residenceAddress: '',
                        originCity: '',
                        destinationCity: '',
                        isMinor: false,
                        relationship: '',
                        notes: ''
                    }];
                    // Agregar filas vacías según cantidad esperada de adultos + niños
                    const totalGuests = (Number(b.adults) || 1) + (Number(b.children) || 0);
                    for (let i = 1; i < totalGuests; i++) {
                        occupants.push({
                            fullName: '',
                            documentType: 'DNI',
                            documentNumber: '',
                            nationality: 'Argentina',
                            residenceAddress: '',
                            originCity: '',
                            destinationCity: '',
                            isMinor: i >= (Number(b.adults) || 1),
                            relationship: i >= (Number(b.adults) || 1) ? 'Hijo/a' : '',
                            notes: ''
                        });
                    }
                }

                renderOccupantCards();
            })
            .catch(err => {
                console.error('[Booking Fácil Pre-Checkin] Error al conectar con el servidor:', err);
                loadingCard.innerHTML = '<p class="wbf-error-text">Error al conectar con el servidor.</p>';
            });
        }

        function renderOccupantCards() {
            const container = document.getElementById('wbf-occupants-list');
            if (!container) return;

            container.innerHTML = occupants.map((occ, idx) => {
                const isPrimary = idx === 0;
                return `
                <div class="wbf-occ-card" data-index="${idx}">
                    <div class="wbf-occ-card-header">
                        <div class="wbf-occ-title">
                            <span>👤 Pasajero #${idx + 1}</span>
                            ${isPrimary ? '<span class="wbf-primary-badge">Titular</span>' : ''}
                        </div>
                        ${!isPrimary ? `<button type="button" class="wbf-remove-btn" onclick="window.wbfRemoveOccupant(${idx})">🗑️ Eliminar</button>` : ''}
                    </div>

                    <div class="wbf-form-row">
                        <div class="wbf-group">
                            <label>Nombre y Apellido Completo *</label>
                            <input type="text" required value="${escapeHtml(occ.fullName)}" oninput="window.wbfUpdateField(${idx}, 'fullName', this.value)" placeholder="Ej: Juan Pérez" />
                        </div>
                        <div class="wbf-group wbf-doc-grid">
                            <div class="wbf-group">
                                <label>Tipo *</label>
                                <select onchange="window.wbfUpdateField(${idx}, 'documentType', this.value)">
                                    <option value="DNI" ${occ.documentType === 'DNI' ? 'selected' : ''}>DNI</option>
                                    <option value="PASAPORTE" ${occ.documentType === 'PASAPORTE' ? 'selected' : ''}>Pasaporte</option>
                                    <option value="CEDULA" ${occ.documentType === 'CEDULA' ? 'selected' : ''}>Cédula</option>
                                    <option value="OTRO" ${occ.documentType === 'OTRO' ? 'selected' : ''}>Otro</option>
                                </select>
                            </div>
                            <div class="wbf-group">
                                <label>Nº de Documento *</label>
                                <input type="text" required value="${escapeHtml(occ.documentNumber)}" oninput="window.wbfUpdateField(${idx}, 'documentNumber', this.value)" placeholder="Ej: 35123456" />
                            </div>
                        </div>
                    </div>

                    <div class="wbf-form-row">
                        <div class="wbf-group">
                            <label>Nacionalidad *</label>
                            <input type="text" required value="${escapeHtml(occ.nationality || 'Argentina')}" oninput="window.wbfUpdateField(${idx}, 'nationality', this.value)" />
                        </div>
                        <div class="wbf-group">
                            <label>Domicilio Real (Calle, Altura, Ciudad) *</label>
                            <input type="text" required value="${escapeHtml(occ.residenceAddress)}" oninput="window.wbfUpdateField(${idx}, 'residenceAddress', this.value)" placeholder="Ej: Av. Corrientes 1234, CABA" />
                        </div>
                    </div>

                    ${isPrimary ? `
                    <div class="wbf-form-row">
                        <div class="wbf-group">
                            <label>Vehículo Marca / Modelo (Opcional)</label>
                            <input type="text" value="${escapeHtml(occ.vehicleBrand || '')}" oninput="window.wbfUpdateField(${idx}, 'vehicleBrand', this.value)" placeholder="Ej: Toyota Hilux / VW Gol" />
                        </div>
                        <div class="wbf-group">
                            <label>Vehículo Patente / Dominio (Opcional)</label>
                            <input type="text" value="${escapeHtml(occ.vehiclePlate || '')}" oninput="window.wbfUpdateField(${idx}, 'vehiclePlate', this.value)" placeholder="Ej: AF 123 CD" />
                        </div>
                    </div>
                    ` : ''}

                    <div class="wbf-form-row">
                        <div class="wbf-group">
                            <label>Lugar de Procedencia (De dónde viene)</label>
                            <input type="text" value="${escapeHtml(occ.originCity)}" oninput="window.wbfUpdateField(${idx}, 'originCity', this.value)" placeholder="Ej: Rosario" />
                        </div>
                        <div class="wbf-group">
                            <label>Destino Posterior (Hacia dónde continúa)</label>
                            <input type="text" value="${escapeHtml(occ.destinationCity)}" oninput="window.wbfUpdateField(${idx}, 'destinationCity', this.value)" placeholder="Ej: Bariloche o Domicilio" />
                        </div>
                    </div>

                    <div class="wbf-form-row wbf-form-row-centered">
                        <label class="wbf-checkbox-wrap">
                            <input type="checkbox" ${occ.isMinor ? 'checked' : ''} onchange="window.wbfToggleMinor(${idx}, this.checked)" />
                            <span>¿Es menor de 18 años?</span>
                        </label>
                        <div class="wbf-group wbf-relationship-group ${occ.isMinor ? '' : 'wbf-hidden'}" id="wbf-rel-group-${idx}">
                            <label>Vínculo / Tutor responsable a cargo *</label>
                            <input type="text" ${occ.isMinor ? 'required' : ''} value="${escapeHtml(occ.relationship)}" oninput="window.wbfUpdateField(${idx}, 'relationship', this.value)" placeholder="Ej: Hijo / Padre a cargo" />
                        </div>
                    </div>
                </div>
                `;
            }).join('');
        }

        window.wbfUpdateField = function(idx, field, val) {
            if (occupants[idx]) {
                occupants[idx][field] = val;
            }
        };

        window.wbfToggleMinor = function(idx, isMinor) {
            if (occupants[idx]) {
                occupants[idx].isMinor = isMinor;
                const relGroup = document.getElementById(`wbf-rel-group-${idx}`);
                if (relGroup) {
                    if (isMinor) {
                        relGroup.classList.remove('wbf-hidden');
                        relGroup.style.display = 'flex';
                    } else {
                        relGroup.classList.add('wbf-hidden');
                        relGroup.style.display = 'none';
                    }
                    const inp = relGroup.querySelector('input');
                    if (inp) inp.required = isMinor;
                }
            }
        };

        window.wbfRemoveOccupant = function(idx) {
            if (occupants.length <= 1) return;
            occupants.splice(idx, 1);
            renderOccupantCards();
        };

        document.getElementById('wbf-btn-add-occ').addEventListener('click', function() {
            occupants.push({
                fullName: '',
                documentType: 'DNI',
                documentNumber: '',
                nationality: 'Argentina',
                residenceAddress: occupants[0]?.residenceAddress || '',
                originCity: occupants[0]?.originCity || '',
                destinationCity: occupants[0]?.destinationCity || '',
                isMinor: false,
                relationship: '',
                notes: ''
            });
            renderOccupantCards();
        });

        document.getElementById('wbf-precheckin-form').addEventListener('submit', function(e) {
            e.preventDefault();
            const feedback = document.getElementById('wbf-feedback');
            const submitBtn = document.getElementById('wbf-btn-submit');

            // Validar que al menos haya 1 y todos tengan nombre y documento
            for (let i = 0; i < occupants.length; i++) {
                const occ = occupants[i];
                if (!occ.fullName.trim() || !occ.documentNumber.trim()) {
                    feedback.className = 'wbf-feedback error';
                    feedback.textContent = `Por favor completa el Nombre y Documento del Pasajero #${i + 1}.`;
                    return;
                }
                if (occ.isMinor && !occ.relationship.trim()) {
                    feedback.className = 'wbf-feedback error';
                    feedback.textContent = `Por favor indica el Vínculo o Tutor del Menor #${i + 1} (Ley 26.061).`;
                    return;
                }
            }

            const originalText = submitBtn.innerHTML;
            submitBtn.disabled = true;
            submitBtn.innerHTML = `Guardando datos... <span class="wbf-spinner"></span>`;

            console.log('[Booking Fácil Pre-Checkin] Enviando pasajeros:', occupants);

            fetch(ajaxUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: new URLSearchParams({
                    action: 'booking_facil_proxy',
                    _wpnonce: nonce,
                    endpoint: `public/precheckin/${token}`,
                    method: 'POST',
                    guests: JSON.stringify(occupants)
                })
            })
            .then(res => res.json())
            .then(data => {
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalText;
                console.log('[Booking Fácil Pre-Checkin] Respuesta del guardado:', data);

                if (data.success) {
                    const mainCard = document.getElementById('wbf-main-form-card');
                    mainCard.classList.add('wbf-hidden');
                    mainCard.style.display = 'none';

                    const successView = document.getElementById('wbf-success-view');
                    successView.classList.remove('wbf-hidden');
                    successView.style.display = 'block';
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                } else {
                    feedback.className = 'wbf-feedback error';
                    feedback.textContent = data.message || 'Error al guardar el pre-check-in.';
                }
            })
            .catch(err => {
                console.error('[Booking Fácil Pre-Checkin] Error de conexión al guardar:', err);
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalText;
                feedback.className = 'wbf-feedback error';
                feedback.textContent = 'Error de conexión. Intenta nuevamente.';
            });
        });

        loadPrecheckinData();
    })();
    </script>
</body>
</html>
    <?php
    exit;
}
add_action( 'template_redirect', 'booking_facil_precheckin_template_redirect' );
