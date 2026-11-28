=== BookingFacil Reservations for Accommodations ===
Contributors: pabloaronnabookingfacil
Tags: booking, reservations, accommodation, camping, events, tickets, saas
Requires at least: 5.8
Tested up to: 7.1.3
Requires PHP: 7.4
Stable tag: 2.2.6
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Accept online reservations for accommodations, campsites, and events. Manage rates, parcel occupancy, event tickets with QR check-in, payments, and confirmations from WordPress.

== Description ==

BookingFacil Reservations for Accommodations connects WordPress lodging, campsite, and event tourism websites with the BookingFacil SaaS platform. It lets property and event owners manage accommodation units (cabins, apartments, hotel rooms), campsite parcels, events & ticket tiers, rates, availability, guest stays, and payment settings from WordPress.

Features include:

* Accommodation unit, rate, and calendar availability management for cabins, hotels, and rentals.
* Dedicated Camping & Parcel Management: operational frontdesk module to register campers, assign pitches/dorms, track vehicle license plates, and monitor real-time parcel occupancy.
* Campsite Cash Flow & Collection Reports: support for partial deposits, pay-on-arrival, stay settlement, and date-filtered revenue breakdowns.
* Event & Ticket Management: create and publish events with photo galleries, YouTube videos, and interactive Google Maps.
* Multi-Tier Tickets & Online Sales: free ($0) or paid tickets via Mercado Pago, capacity allocation per tier, itemized perks, and stock countdown badges.
* Live QR Code Check-in: door control console with device camera QR scanning, audio/visual validation, manual attendee lookup, and attendance rate KPIs.
* Offline Roster & Door Registration: walk-in door sales (Cash, Transfer, Courtesy) with instant QR tickets, printable A4 rosters, and Excel (CSV) exports.
* Reservations, booking blocks, and guest CRM with instant D.N.I. and name autocomplete search.
* Mercado Pago integration for online payments (with 100% and partial deposit modes).
* Elementor Widgets & Shortcodes to display booking search forms, accommodation catalogs, and event directories.
* Housekeeping reporting and daily frontdesk cockpit.
* Discount coupons and multi-rate configuration.

== Installation ==

1. Upload the plugin folder to `/wp-content/plugins/`, or install the ZIP through the WordPress Plugins screen.
2. Activate the plugin through the WordPress Plugins screen.
3. Go to “BookingFacil > License” and follow the steps to connect the site to the BookingFacil service.
4. Configure your property in “BookingFacil > Settings”.

== Frequently Asked Questions ==

= Can I sell tickets and manage events with BookingFacil? =

Yes! Version 2.0 introduces a comprehensive Event & Ticketing suite. You can publish events with photo galleries, video previews, and location maps, create different ticket categories (free or paid via Mercado Pago), sell tickets online with guided checkout, and perform real-time QR code check-in at the door using any smartphone, tablet, or webcam.

= Can I manage campsites, pitches, and camper groups? =

Yes! BookingFacil includes a dedicated Camping & Parcel Management module. You can register walk-in campers and scheduled arrivals, assign parcel numbers or dorms, track vehicle license plates, record group headcounts (adults and children), log partial payments or deposits, and generate date-filtered cash collection reports directly from your WordPress dashboard.

= Do I need a license? =

Yes. The plugin requires an active BookingFacil subscription to synchronize accommodations, rates, and reservations with the central service.

= Can I use the plugin without Mercado Pago? =

Yes. You can enable pay-at-property or bank transfer as alternative payment methods.

= Where is my data stored? =

Accommodation, rate, and reservation data are synchronized with the BookingFacil service. The plugin stores the license API key and email in the WordPress options table.

== External services ==

This plugin connects to the following external services:

* **BookingFacil SaaS**: required to provide accommodation management, availability, reservations, license validation, and optional telemetry.
  * The plugin sends the site URL, configured property and reservation data, the license email and API key, and an installation identifier when needed to validate the license, synchronize the property, or process a reservation. If the administrator explicitly opts in to telemetry, it also sends the site name, administrator email, WordPress version, and plugin version.
  * Service terms: https://bookingfacil.com.ar/terminos
  * Privacy policy: https://bookingfacil.com.ar/privacidad
* **iCalendar (iCal) feeds**: used to provide accommodation availability feeds that property owners may optionally import into third-party calendar services, such as Airbnb or Booking.com.
  * The plugin provides a BookingFacil-hosted `.ics` feed URL containing availability and booking-blocking dates for an accommodation unit. The plugin does not send data directly to third-party calendar services; data is shared with them only if the property owner manually adds the feed URL to those services.
  * Privacy policy: https://bookingfacil.com.ar/privacidad
* **Mercado Pago**: used only when the administrator enables Mercado Pago payment processing or tests Mercado Pago credentials.
  * The plugin sends the merchant access token to Mercado Pago to verify the connected merchant account. When the administrator clicks "Test connection", the access token is sent to the `https://api.mercadopago.com/users/me` endpoint. Guest payment data is processed by Mercado Pago during payment flows.
  * Terms of service: https://www.mercadopago.com.ar/ayuda/terminos-y-condiciones_299
  * Privacy policy: https://www.mercadopago.com.ar/privacidad/declaracion-privacidad
* **Cloudflare Turnstile**: optional anti-bot protection for the public booking form when a Turnstile site key is configured by the BookingFacil service.
  * When the booking form is displayed, the visitor’s browser loads Cloudflare’s Turnstile script and sends the data required by Cloudflare to evaluate the challenge.
  * Terms of service: https://www.cloudflare.com/terms/
  * Privacy policy: https://www.cloudflare.com/privacypolicy/
* **WhatsApp**: optional contact links for property owners and guests.
  * When a visitor or administrator selects a WhatsApp contact link, their browser is redirected to `https://api.whatsapp.com/send` (or `https://wa.me`) with the configured phone number and the message text. No data is sent to WhatsApp until the link is selected.
  * Terms of service: https://www.whatsapp.com/legal/terms-of-service
  * Privacy policy: https://www.whatsapp.com/legal/privacy-policy
* **YouTube**: optional embedded videos on published event pages.
  * When an event has a video URL configured by the site owner, the visitor's browser loads a `https://www.youtube-nocookie.com` iframe (YouTube's privacy-enhanced mode). No data is sent to YouTube unless the visitor loads a page containing an embedded event video.
  * Terms of service: https://www.youtube.com/t/terms
  * Privacy policy: https://policies.google.com/privacy
* **Google Maps**: optional embedded location maps on published event pages.
  * When an event has location coordinates configured by the site owner, the visitor's browser loads a `https://maps.google.com` iframe showing the event location. No data is sent to Google unless the visitor loads a page containing an embedded event map.
  * Terms of service: https://maps.google.com/help/terms_maps/
  * Privacy policy: https://policies.google.com/privacy

== Screenshots ==

1. Accommodation units dashboard.
2. Rate calendar editor.
3. Accommodation unit editor.
4. Confirmed reservation.
5. Booking calendar view.
6. Reservation view.
7. Payment methods.
8. Housekeeping control.

== Changelog ==

= 2.2.6 =
* Fixed Reservations List Ordering: upcoming bookings with a remaining deposit balance are now sorted strictly by check-in date ascending alongside paid-in-full upcoming bookings, reserving debt-first ordering exclusively for past stays with overdue balances.

= 2.2.5 =
* Reservation Calendar / Planning Overhaul: added 7-day, 15-day, and Month zoom views with dynamic column widths, adaptive reservation blocks (clean single-line guest name on short stays without broken wrapping), higher contrast styling, and a rich hover detail card (status, guest info, dates, nights, guests, total/paid/balance).

= 2.2.4 =
* Fixed a global script localization collision in the General Settings screen (bookingFacilLocationsConfig) that could overwrite bookingFacilConfig and produce malformed Assistant/License links (404), plus added defensive fallbacks when building admin URLs.

= 2.2.3 =
* Customizable WhatsApp Operational Messages: configure custom templates with line breaks, emojis, links, live WhatsApp preview, and dynamic placeholders (`{nombre}`, `{alojamiento}`, `{unidad}`, `{ingreso}`, `{egreso}`) for Arrival, In-Stay, and Farewell messages across Reception (Frontdesk) and Camping operations, synced with the Booking Fácil backend.

= 2.2.2 =
* Guided Setup Assistant Overhaul (Hosted Parity): two-tab onboarding flow with Business Profile selection (Accommodations, Events, Camping) that automatically advances to the numbered setup roadmap once saved and opens directly on the roadmap on subsequent visits.
* Services Before Units: adds a dedicated "Servicios y Comodidades" step ahead of "Unidades Habitacionales" so amenities are configured before creating rooms or cabins, along with clear prerequisite states for dependent steps (such as Rates waiting on Units, or SaaS steps waiting on License) and collapsible completed/advanced sections.
* In-Plugin Step-by-Step Guide Bar: introduces a lightweight, minimizable guide bar rendered exclusively inside Booking Fácil admin screens (never outside plugin screens), highlighting what to configure on the active screen and guiding directly to the next pending step upon saving.
* Priority Menu Visibility & WordPress.org Hardening: promotes "🚀 Asistente" to the top of the Booking Fácil submenu with a native WordPress pending counter, replaces inline `<style>` output in `admin_head` with `wp_add_inline_style`, removes inline styles and browser `alert()` dialogs from the wizard, and uses safe DOM construction across wizard and guide scripts.

= 2.2.1 =
* Security Hardening — Camping Revenue Report Removed: the income report modal and its "Reporte de Ingresos" button were removed from the Camping & Parcels worksheet — it exposed cash flow, balance debts, and the printable till breakdown to any wp-admin user without passing the Reports PIN. The camping header now shows a "📊 Reportes" shortcut linking to the PIN-protected Centro de Reportes, so all financial data flows through a single gated zone.
* No backend changes required — works with the Reports Center introduced in 2.2.0.

= 2.2.0 =
* NEW — Centro de Reportes (PIN-protected): a new "📊 Reportes" admin section unifies financial reporting in one place — accommodations (reservation folio payments), camping parcels, and event ticket sales — with date-range filters, quick presets, per-method breakdowns, pending-balance tables, and print-friendly output.
* Secure Zone with PIN Gate: the reports area is protected by a configurable 4-8 digit PIN verified server-side (hashed with wp_hash_password). Data requests only succeed while the zone is unlocked (20-minute sliding window), with a 5-attempt lockout, manual "Bloquear" button, and in-page PIN setup/change. All financial endpoints behind the gate are whitelisted server-side — no data leaks to other wp-admin users.
* Camping Farewell Messages: the parcels worksheet now includes a "💬 Despedida" WhatsApp button (matching the daily-operations board) that opens a pre-written thank-you/farewell message addressed to the camper and signed with your property name — visible on every stay with a phone number.
* Clearer Housekeeping Automation Copy: the three auto-dirty rules (check-in / check-out / nightly audit for occupied units) now explain that they are independent combinable triggers, not mutually exclusive modes — and the nightly option no longer claims a non-existent 2:00 AM cron.
* Requires backend API with the new /reports/* endpoints deployed.

= 2.1.1 =
* Active-First Reservations View (Hosted Parity): the Reservations & Blocks list now opens on "Activas (Próximas, en curso o con deuda)" — upcoming, in-house and balance-due bookings — hiding paid-out historical and cancelled reservations by default. Typing a search, picking a date range, or filtering by Cancelled/Blocked status automatically includes historical records so nothing is missed; "Todas (incluye histórico)" remains available.
* Check-in Date Range Filters: new "Ingreso desde / Ingreso hasta" date pickers filter the list by arrival date, are cleared by "Limpiar filtros", and are reflected in the printed report header.
* Pagination: reservation listings now paginate 12 records per page (desktop table and mobile cards) and reset to page 1 whenever a filter, search or KPI changes — keeping the KPI counters and calendar view in sync on the same filtered dataset.
* Print-Aware: the printed bookings report now includes the applied date range and prints the full filtered set (not just the visible page).

= 2.1.0 =
* Ticket Order Management & Confirmations (Hosted Parity): the event orders list now mirrors the hosted SaaS experience — 10-per-page pagination with « Anterior / Siguiente » controls and live-refresh of the selected order detail after reloads.
* Confirm Pending Orders: pending orders can now be confirmed directly from wp-admin ("✅ Confirmar pago" button with explicit confirmation) via the new POST events/orders/:orderId/confirm proxy route — activates the tickets and emails the QR passes to the buyer.
* Clear Order-State Rules: cancelled orders are now irreversible (no action buttons, definitive annulment notice), and paid orders only allow cancellation after an explicit warning — and never once a ticket has been used at the door.
* Safer Manual Door Sales & Check-in: issuing paid tickets from the manual door-sale form and confirming a door check-in (QR scan, code entry, or attendee list) now both require an explicit confirmation step showing the ticket code and holder, matching the hosted frontdesk rules.

= 2.0.9 =
* Staff Action Attribution: every API request from wp-admin now identifies the acting WordPress user (X-WP-User header), so the Booking Fácil activity log records exactly who registered payments, cancelled bookings, ran check-ins/outs, or changed settings — not just which site. Fully backward compatible, no action needed on existing installs.

= 2.0.8 =
* Streamlined Single-Unit Public Checkout: unified public accommodation booking forms to reserve 1 physical unit per reservation (matching the Hosted booking engine), preventing guest confusion between accommodation count and guest headcount while ensuring 1-to-1 physical unit assignment in the Gantt occupancy calendar and housekeeping views.

= 2.0.7 =
* Multiple Unit Reservations Clarity: added explicit quantity indicator badge (e.g. "x2 un.") across administrative reservation tables and stay details modal.
* Dynamic Stay & Quantity Rescheduling: administrators can now adjust reserved unit quantities directly from the "Modify Dates / Quantity" panel with live pricing quote updates and folio synchronization.
* Public Booking Quantity Guidance: improved guest accommodation quantity input with contextual help notes and live warning notices to prevent confusion between unit count and guest headcount.
* Price Recalculation Fix: resolved payment option total desynchronization during instant quantity updates on the public booking detail modal.

= 2.0.6 =
* Multi-Attendee Group Tickets: support for team and group ticket categories (e.g. Duos, Relays, Squads, Box passes) where purchasing a single ticket deducts exactly 1 quota from stock while collecting attendee details and issuing distinct QR accreditation passes for all N included participants.
* Custom Extra Form Fields per Ticket Tier: organizers can now define tailored custom fields (Text, Number, or Dropdown Select with comma-separated options) per ticket category to collect vital participant data (e.g. Birth Year, T-Shirt Size, Blood Type, Affiliated Club/Gym, CUIT/Tax ID) during online and manual checkouts.
* Enhanced Attendee & Roster Views: custom field responses and multi-attendee team member indexes are now clearly displayed across the WordPress order details view, attendee lists, check-in lookup, and exported rosters.

= 2.0.5 =
* Event Downloadable Documents & External Resources: event organizers can now attach downloadable PDF files, images (such as medical forms, waiver agreements, and competition rules), and external web URLs with customizable titles. Attendees can view and download them directly from the public event page or reservation checkout modal.
* Enhanced Door Sales & Payment References: added "Other" as a manual ticket order payment method, alongside Cash, Bank Transfer, and Courtesy. Organizers can now record optional payment reference numbers, check notes, or transfer receipts, which are clearly shown in the order details and attendee rosters.
* Trial & Expired Quota Guard for Door Sales: manual ticket generation is now strictly protected by trial ticket quotas and subscription active status, alerting administrators with an actionable license upgrade notice and preventing out-of-plan ticket issuance.
* Rich Text & Sanitized HTML Event Description: event descriptions now render formatted HTML (bold, lists, headings, links) properly on event pages and modals while safely stripping HTML tags in multi-card catalog summaries.

= 2.0.4 =
* Responsive Subscription Plan Selector: redesigned plan change and activation interface into a clean 3-column horizontal grid matching the SaaS hosted experience, complete with real-time unit limit validation and direct Mercado Pago activation.
* Graceful Trial & Expired Over-Quota Handling: friendly, non-alarmist public frontdesk notice when free trial capacity or subscription expires, guiding guests smoothly to WhatsApp direct assistance without revealing account billing internals.
* WordPress.org Guideline Compliance: eliminated inline styles, unified CSS architectures, and verified sanitized payload transport across all administrative and frontend booking modules.

= 2.0.3 =
* Operational Priority Sorting: the reservations list now orders bookings by frontdesk urgency — unassigned units first, then in-house guests, outstanding balances, upcoming arrivals, and history — replacing plain date ordering.
* "Pending" KPI Redefined: the pending card now counts any reservation with an outstanding balance (not only pending_payment status) and clicking it filters by debt across all statuses.
* Full-Width Occupants Card: the Passenger Book / Occupants card (Ley 18.828) moved to a dedicated full-width row with a redesigned header for better readability.
* Global Services SaaS Sync: global services are now pushed to the BookingFacil service on save and hydrated from the property on page load.

= 2.0.2 =
* One-Time Activation Tokens: reactivation links generated by the SaaS now carry a single-use token (48-hour expiry, domain-bound) instead of the raw API key — a forwarded or leaked link can no longer be reused on another site.
* Token Exchange Endpoint: the plugin redeems the activation token server-side via POST /activate-token and stores only the real API key locally.
* Clearer Failure Notices: failed token redemptions show a dedicated "enlace de activación" error on the license page instead of a generic rejection.
* Transport Logging: token redemption and API connectivity errors are logged locally for easier support on customer sites.

= 2.0.1 =
* License Reactivation Flow Fix: the one-click activation link from the Booking Fácil portal now processes credentials before admin headers are sent, fixing a blank license page after following the link.
* Live License Verification Result: after activation, the SaaS License page displays a real server-side validation notice with the linked account holder, plan name, and expiration date — or the exact rejection reason.
* Login Resume: opening the activation link without an active WordPress admin session now redirects to wp-login.php and resumes activation after sign-in instead of ending in an empty response.
* Contact & Mercado Pago Email Resync: reactivating restores the notification and Mercado Pago emails stored in the SaaS account that a license reset may have cleared.

= 2.0.0 =
* Major Release: Complete Event Management & Ticketing Suite: introduces full-featured event planning, ticket publishing, online ticket sales, and physical entrance gate control.
* Event Administration: full lifecycle event management (Draft, Published, Cancelled, Finished) with rich TinyMCE description editor, up to 6 media gallery images via WordPress Media Library, YouTube video embeds, and Google Maps latitude/longitude coordinates.
* Multi-Tier Ticket Configuration: support for tiered tickets (General, VIP, Early Bird), individual type capacity caps against global event quotas, max-per-order limits, line-item perk bullet lists, and Mercado Pago connectivity alerts for paid tickets.
* Frontdesk Door Check-in & QR Scanner: dedicated check-in console with device camera QR scanning, audio/visual validation cues (Valid, Already Used with timestamp, Invalid), real-time attendance rate progress bar, and instant one-click manual attendee search and check-in.
* Manual Door Orders & Courtesy Passes: on-site ticket emission for walk-ins with Cash, Bank Transfer, or Courtesy payment types, generating instant tickets with QR codes and printable vouchers.
* Attendee Roster & Offline Backup: search and filter orders by payment status, export full attendee lists to Excel (CSV), and print formatted A4 attendee rosters for disconnected door operations.
* Frontend Shortcodes & Interactive Checkout: [booking_facil_events] (responsive 1-4 column grid or list layout) and [booking_facil_event id="N"] (rich single event view with gallery navigation dots, video player, maps, and dynamic availability badges). Guided multi-step modal checkout supporting free instant registration and Mercado Pago checkout.
* Elementor Integration: two new native Elementor widgets (Booking_Facil_Events_Widget and Booking_Facil_Event_Widget) with layout, columns, background colors, and white-label branding controls.
* Dashboard Widget Integration: added 4th WordPress Dashboard overview card tracking active events, ticket sales progress, revenue, and quick-links to door check-in.

= 1.3.24 =
* Frontdesk Stay Completion & Early Departure: introduced dedicated "Finalizar Estadía" workflow for departures and in-house guests, supporting early check-outs with dynamic night shortening and price recalculation, pending balance alerts, and direct on-site collection.
* Camping Revenue & Cash Flow Report: added formal printable A4/PDF revenue report for campsites featuring property branding, date range, collection KPIs, payment method breakdowns, and itemized transaction receipts.
* Passenger Book (Ley 18.828) Camping Integration: unified lodging bookings and campsite stays in the official passenger book with a dedicated source filter (All, Lodging, Camping) and combined summary counters.
* Guest CRM & Document Identification: guest email is now optional when legal document identification (D.N.I. or Passport) is provided, and Excel guest export now consolidates accommodation and campsite stays.
* Reservations List Printable Report: added "Imprimir / PDF" export button to the reservations list view, generating a clean A4 landscape document with active filters, assigned physical units, and total balance summaries.
* WordPress Coding Standards & Styling: replaced inline CSS styles across modals and capacity counters with semantic prefixed stylesheets, supporting full input type coverage (tel, email).

= 1.3.23 =
* Manual Booking Creation: allows lodging managers to register delayed or ongoing bookings with check-in dates prior to today, with an intuitive confirmation prompt.
* Automatic Email Suppression for Past Stays: automatically disables email delivery to guests if the manual stay has already finished.
* Interactive Unit Availability Cards: introduced interactive visual unit cards in manual reservations displaying live rates, available physical counts, and detailed blockage/unavailability reasons.
* Operator Availability Override: allows operators to proceed with booking registration under manual responsibility when units lack validated online inventory.
* Adult & Child Capacity Definitions: clarified adult bed capacities (which children can also occupy) vs. extra child-only beds/cribs with real-time total person counters in unit settings.
* Public Search Capacity Display: updated range recommendations and availability chips to state "Hasta X personas" including adult and child capacities.

= 1.3.22 =
* Frontdesk Daily Operations: added interactive confirmation alert prior to check-in registration to prevent accidental clicks.
* Frontdesk Check-in Workflow: registering a check-in instantly moves the reservation from Scheduled Arrivals to In-House Guests, automatically updating stay counters and physical room occupancy in real time.
* Frontdesk Reversible Check-in: introduced "Deshacer Check-in" action on today's in-house cards to restore reservations back to arrivals if registered by mistake.
* Housekeeping Express Cards: added distinct visual atmospheres, status badges, and guest indicators distinguishing occupied lodging units (indigo night theme) from vacant/available units (clean neutral dark).
* Housekeeping Occupancy Counters: added total occupied vs. vacant lodging unit counters to the Housekeeping header alongside clean/dirty status.

= 1.3.21 =
* Camping & Parcel Management: added dedicated operational module for campsites, pitches, and dorms with active stay tracking, group counts, vehicle registration, and custom notes.
* Camping Financial Control: supports partial and full payments, on-arrival registration, and filtered financial reporting between dates with total collections and method breakdowns.
* Stay Completion Flow: added checkout confirmation modal with clear irreversibility notice, audit trail, and completed status tagging.
* Guest Autocomplete & CRM Search: enhanced live search by D.N.I. and guest name with floating suggestion dropdowns in both New Reservation and Camping check-in forms.
* Admin Dark Mode & Design Refinements: improved contrast, padding balance in 3-column check-in forms, responsive layouts, and dynamic asset cache-busting.

= 1.3.20 =
* Admin Menu Hierarchy & Thematic Dividers: introduced intuitive section iconography across all administrative submenu items and subtle visual dividers (Daily Operations, Accommodation & Pricing, Configuration, and SaaS Account) for fast scanning.
* Single-Line Submenu Rhythm: streamlined submenu item labels ("Reservas", "Unidades", "Tarifas", "Facturación") with strict nowrap styling, preventing awkward line wrapping in standard WordPress sidebars.
* Date Formatting Standardization: enforced strict DD/MM/YYYY formatting across tariff health and expiration advisories in the dashboard.

= 1.3.19 =
* Rates Health Audit Diagnostics: resolved an issue where units with active rates for today were mistakenly reported as unpriced if their coverage window was under 15 days.
* Accurate Rate Expiration Warnings: introduced clear distinction between unpriced units (preventing online booking) and units with active pricing that expire soon, ensuring exact operational guidance.
* KPI Indicator Refinements: updated "A la Venta Hoy" indicator to display green status only when 100% of lodging units have active pricing.

= 1.3.18 =
* WordPress Dashboard Cockpit: completed a comprehensive 3-column operational cockpit on the WordPress dashboard with two new native widgets: "Salud de Tarifas y Cobertura" and "Radar Semanal y Cobranzas".
* Rate Coverage Health: automated audit of active lodging unit pricing for today with proactive missing-rate warnings and upcoming tariff start indicators to prevent lost bookings.
* Weekly Radar & Frontdesk Cash Flow: real-time 7-day arrival projection strip with relative arrival timing ("Llega hoy", "Llega mañana"), payment badges (100% paid vs remaining balance), and one-click direct charge workflow for receptionists.
* Dashboard Cache & Performance: transient caching with manual instant refresh action, maintaining optimal admin dashboard loading speed.

= 1.3.17 =
* WordPress 7.1.2 Compatibility: verified full compatibility and standards compliance with WordPress 7.1.2.
* Daily Frontdesk Operations: revamped "Operativa del Día" with modern, responsive tabbed view without inline styles adhering strictly to WordPress coding standards.
* Reordered Admin Menu: restructured admin menu items according to lodging daily operational priority (Frontdesk, Reservations, Housekeeping, Passenger Book, Guests, etc.).
* WordPress Dashboard Widget: introduced native dashboard widget "Novedades y Anuncios de Booking Fácil" with dynamic feed to keep property managers informed of system updates.
* Email Queue & Deliverability KPI: improved AJAX proxy authorization and real-time dashboard layout with a dedicated "Total Histórico" card in first position, followed by today, hourly throughput, queue, retries, and failures.

= 1.3.16 =
* Email Notifications & Deliverability Dashboard: introduced dedicated administrative monitoring screen with real-time deliverability KPI metrics (pending queue, sent today, hourly throughput, retrying jobs, and permanent failures).
* Email Deliverability Testing: added multi-scenario email demonstration tool (Guest Confirmation, Pre-Arrival Reminder 48h, Cancellation Notice, and Owner Alert) directly from the admin panel.
* Email Template Enhancements: formatted check-in instructions with dedicated spacing, step-by-step badges, bold titles, and direct WordPress admin deep links for new reservation notifications.
* Deliverability Diagnostics: integrated SPF, DKIM, and DMARC verification guidance and dedicated Amazon SES cloud infrastructure support.

= 1.3.15 =
* Reservations Dashboard: excluded cancelled reservations from the default "All Reservations" view and KPI counters, reducing operational noise for daily use.
* Cancelled Reservations: cancelled bookings no longer contribute to debt balance or "needs attention" classification on the backend.
* Manual Booking: email field is now optional when creating a manual reservation.
* Manual Booking Dates: integrated Flatpickr date picker with enforced constraints — check-in cannot be before today, check-out must be after check-in (minimum 1 night).
* Manual Booking Layout: fixed "Stay & Room" section overflowing outside its designated column in the two-column form layout.

= 1.3.14 =
* Payment Settings: preserves line breaks and multiline formatting in bank transfer instructions using WordPress sanitize_textarea_field in the AJAX proxy.

= 1.3.13 =
* Carousel Arrows Compatibility: scoped CSS rules for accommodation image carousel arrows to prevent third-party theme styles from distorting navigation buttons or icons.
* Strict Rate Coverage Enforcement: validates that 100% of queried nights have configured rates, displaying clean "Sin tarifa" breakdown notices when nights are unpriced.
* Rates Admin Clarification: updated table headers and modal tips to explicitly indicate that "Fecha Hasta" represents the last lodging night covered.
* Search Results & Detail Modal: resolved JavaScript reference issue when opening unit details directly from search results.
* Checkout & Payments: fully integrated 100% and partial payment switches for Bank Transfer and Mercado Pago.

= 1.3.12 =
* Payment Methods: added toggle switch to enable or disable 100% full payment for Bank Transfer and Mercado Pago, allowing accommodations to enforce deposit-only bookings if desired.
* Frontend Checkout: dynamically respects the property's 100% full payment configuration in the reservation modal and step 2 checkout options.
* Passenger Book (Ley 18.828): enhanced manual passenger registration error handling with descriptive user messages and diagnostic console logging.

= 1.3.11 =
* Subtle Branding & White-label: added discreet, non-intrusive "Booking Fácil" badges across the search form, accommodation catalog, results modal, unit detail, and booking confirmation voucher.
* White-label Control: introduced shortcode parameter `show_branding="yes|no"`, Elementor widget switchers, a general setting in WP Admin, and the PHP filter `booking_facil_show_branding` for complete white-label flexibility.
* Accessibility & SEO: added descriptive ARIA labels, external link security attributes (nofollow noopener), and monochrome B&W SVGs compliant with WordPress.org guidelines.

= 1.3.10 =
* Public Search Form: dynamically inspects lodging units to only display amenities currently in use in advanced search filters, cleanly hiding catalog items not offered by any accommodation unit.
* Public Search Form: restored responsive stepper buttons, SVG iconography, search submit styling, and centered advanced filters toggle pill.

= 1.3.9 =
* Services & Amenities Management: added fixed table column headers (Icon, Service / Amenity Name, Status / Action) for clear administrative guidance.
* Custom Icon Selector: introduced an interactive searchable dropdown with live SVG icon previews across 7 lodging categories, covering 44 monochrome open-source icons (connectivity, climate, outdoors, kitchen, parking, accessibility, camping, and security).
* Automatic Keyword Heuristic: intelligent icon suggestion based on amenity name keywords (e.g. WiFi, swimming pool, barbecue, air conditioning, jacuzzi).
* Accommodation Editor & Live Card Mockup: added bedrooms, bathrooms, and 60-character highlighted feature fields with real-time responsive 2-column card mockup preview and featured card amenity stars.
* Design & Consistency: standardized all service badges and SVGs into clean, high-contrast monochrome styles across administration, Elementor, and public shortcodes.

= 1.3.8 =
* Availability Search: added smart accommodation season ranges and unit recommendation cards when no direct availability is found for the requested dates, allowing guests to view active seasons and book with 1 click.
* Availability Search: fixed duplicate error messages and added strict validation for minimum stay rules and real inventory pricing before suggesting alternative dates.
* WordPress Guidelines & Security: completely removed inline styles from the search modal and error containers, replacing them with semantic prefixed CSS classes, and ensured strict escaping across all dynamic DOM elements.

= 1.3.7 =
* Payment Methods & Checkout: fixed an access permission issue in the AJAX proxy where unauthenticated guests could not read the property's configured payment settings, causing the booking modal to fallback to On-Arrival Payment only instead of displaying active Mercado Pago and Bank Transfer options.
* Booking Modal: ensured asynchronous payment settings promise resolution in the unit detail modal and checkout step 2, instantly reflecting active payment options.

= 1.3.6 =
* Elementor Search Widget: added dedicated "Advanced Filters Panel" style section to customize panel background color, border color, section headings, amenity labels, and price min/max input fields.
* Advanced Filters Panel: updated default panel background to a subtle adaptive translucent glassmorphism effect to ensure white labels remain perfectly legible over dark and image backgrounds.
* SaaS License Management: fixed low-contrast text visibility for "Connection" and "API Key" table labels under the admin dark theme.
* SaaS License Management: fixed plan usage progress bars (Accommodation Unit Types and Physical Rooms/Cabins) by replacing invalid static CSS syntax with dynamic inline styles and dark track styling.

= 1.3.5 =
* Search Results & Catalog: converted search results and unit detail/checkout views into an elegant modal overlay, preventing background images and hero section layouts from stretching or clipping.
* Responsive Accommodation Grid: redesigned the accommodation cards layout to display in 3 columns on wide screens, 2 columns on tablets, and 1 column on mobile devices.
* Analytics & Conversion Funnel: native integration with Google Tag Manager (GTM) and Google Analytics 4 (GA4) eCommerce events via window.dataLayer (view_search_results, view_item, begin_checkout, purchase) to measure marketing funnels and ad ROI on Google Ads and Meta Pixel.
* General Settings: added a dedicated Google Tag Manager (GTM) Container ID field with automatic script injection and clear guidance for non-technical users.

= 1.3.4 =
* Elementor Search Widget: added brand color controls for search title, magnifying glass icon, field labels, search button (normal and hover), and advanced filters button (normal and hover).
* Elementor Search Widget: added interactive backdrop-filter blur slider to dynamically control container glassmorphism blur depth.

= 1.3.3 =
* Elementor Search Widget: optimized mobile layout with centered search icon and single-line title.
* Elementor Search Widget: full-width search submit button on mobile devices for improved touch accessibility.
* Advanced Filters: price range inputs (Min and Max) now seamlessly share 100% of available container width.
* Pre-Check-in Online: fixed CSS display conflict to ensure the public passenger registration form renders immediately upon loading.
* Pre-Check-in Online: automatic assignment of booking check-in and check-out dates to guest passenger records.

= 1.3.2 =
* Passenger Book and Transit Sheets: redesigned manual and edit modal into 5 themed blocks with a structured 2-column layout (Stay/Accommodation, Passenger info, Residence address, Vehicle & Transit, Minors & Observations).
* Added comprehensive transit and lodging fields: direct contact phone, city/locality, province, vehicle brand/model, vehicle plate/domain, and adult/child group counts.
* Fixed date picker and timezone handling (UTC offset shift) when loading, formatting, and editing check-in / check-out dates with Flatpickr.
* Booking Occupants Management: reorganized the internal occupants form in reservation management into 4 themed blocks with 2 columns, adding vehicle and contact phone badges in the occupants table.
* Enriched public pre-check-in, PDF official passenger book export (landscape A4), and CSV/Excel exports with the new vehicle, transit, and contact data.

= 1.3.1 =
* Setup Wizard improvements: full-width layout, automated diagnostic cards, Elementor/Front-Page shortcode detection, and per-unit rate breakdown.
* Rates and Availability: auto-load first unit on entry and enhanced selector with visual indicators for active, expired, and missing rates.
* License management: improved plan selection and checkout flow for coupon and trial accounts.
* Added escapeHtml helpers across admin scripts for enhanced UI security.

= 1.3.0 =
* Added support for multiple notification and contact email addresses in Settings.
* Added dedicated Mercado Pago email field, decoupling gateway payouts from notification emails.
* Added manual occupant/passenger registration without prior reservations in Passenger Book (ideal for campsites, parcel rentals, and direct guests).
* Fixed date modification panel display toggle in admin reservation modal.
* Added passengers endpoint to administrative proxy whitelist.

= 1.2.15 =
* Added booking-specific passenger records (BookingGuest) to support Argentina's Ley 18.828 passenger book requirements.
* Added admin occupant management in the reservation modal.
* Added secure public pre-check-in flow for guests.
* Added passenger book report with filters and PDF/CSV exports.
* Automatic creation of primary passenger from reservation holder in public and manual bookings.

= 1.2.14 =
* Removed remote image URLs from shortcode examples in the integration page.
* Removed inline <style> blocks from frontend QR payment status and moved spinner animation to frontend-common.css.
* Adjusted guest booking email subject/body to indicate "pending payment" status when the booking is not yet confirmed.

= 1.2.13 =
* Replaced remote sample asset URLs in admin integration examples and placeholders with local relative paths.
* Renamed localized JavaScript global variables to use the bookingFacil prefix (bookingFacilConfig, bookingFacilProxy, bookingFacilAdminFetch) complying with WordPress.org guidelines.
* Removed hardcoded fallback phone numbers from WhatsApp actions.

= 1.2.12 =
* Fixed loading of administrative styles and scripts on plugin submenu pages.

= 1.2.11 =
* Updated the plugin identity and English directory metadata.
* Sanitized proxied query parameters and JSON request bodies.
* Documented external services.
* Removed the unnecessary translation loading call for WordPress.org.

= 1.2.10 =
* Responsive layout improvements for accommodation cards.

== Upgrade Notice ==

= 2.2.6 =
* Recommended bugfix: ensures upcoming reservations are always ordered chronologically by check-in date regardless of deposit balance.

= 2.2.5 =
* Recommended update: dramatically improves readability on short 1-3 night bookings in the calendar planning view with 7/15-day zoom, adaptive labels, and rich hover cards.

= 2.2.4 =
* Recommended bugfix: fixes the Setup Assistant link (404) and restores global plugin configuration on the General Settings page.

= 2.2.3 =
* Recommended update: adds customizable WhatsApp operational message templates (Arrival, In-Stay, and Farewell) with emojis, line breaks, links, live preview, and backend sync for Frontdesk and Camping.

= 2.2.2 =
* Recommended update: introduces the guided step-by-step Setup Assistant (business profile selector, Services before Units, prerequisite roadmap, and an in-plugin minimizable guide bar) matching the hosted panel experience.

= 2.2.0 =
* New PIN-protected Reports Center (accommodations + camping + events income) and WhatsApp farewell button in camping. IMPORTANT: deploy the backend API first — the new /reports/* endpoints are required for the reports section to work.

= 2.1.1 =
* Recommended update: reservations list now defaults to active/upcoming/in-debt bookings, adds check-in date filters and 12-per-page pagination — same view rules as the hosted version.

= 2.1.0 =
* Recommended update: adds pending-order confirmation, order pagination, and explicit safety confirmations for door sales and ticket check-in — same state rules as the hosted version. Requires the updated Booking Fácil backend (events/orders/:id/confirm).

= 2.0.9 =
* Recommended update: wp-admin actions are now attributed to the specific WordPress user in the SaaS activity log (Seguridad › Actividad). Requires the updated Booking Fácil backend.

= 2.0.8 =
* Recommended update: streamlines public accommodation checkout to 1 unit per reservation (matching Hosted engine) to prevent guest headcount confusion and ensure 1-to-1 Gantt unit assignment.

= 2.0.7 =
* Recommended update: fixes live payment total updates on accommodation quantity changes, adds clear quantity guidance for guests, and enables unit quantity editing in the admin reservation manager.

= 2.0.6 =
* Recommended update: adds multi-attendee group tickets (Duos, Relays, Squads), custom dynamic form fields per ticket tier (T-shirt sizes, birth year, club), and attendee accreditation details.

= 2.0.5 =
* Recommended update: adds event downloadable attachments (PDF/images/links), "Other" payment method with reference notes for door ticket sales, trial quota guards, and formatted event description rendering.

= 2.0.4 =
* Recommended update: adds 3-column horizontal subscription plan upgrade cards, real-time quota limit checks, graceful public booking notices, and strict WordPress.org standard compliance.

= 2.0.3 =
* Recommended update: reservations list now sorts by operational priority, the pending KPI tracks all outstanding balances, and global services sync with the BookingFacil service.

= 2.0.2 =
* Security update: reactivation links now use single-use, domain-bound tokens — the API key no longer travels in the URL. Requires SaaS backend with /activate-token.

= 2.0.1 =
* Recommended update: fixes a blank screen when using the one-click license activation link and adds a visible verification result after linking.

= 2.0.0 =
* Major release 2.0.0: introduces comprehensive Event & Ticket Management, multi-tier ticket sales, real-time QR camera check-in console, door registration, and Elementor event widgets.

= 1.3.24 =
* Recommended update: adds unified Frontdesk stay completion and early departure recalculation, printable Camping and Reservations reports, and complete campsite integration into Passenger Book and Guest CRM.

= 1.3.23 =
* Recommended update: enhances manual booking creation with delayed/past stay support, interactive unit availability cards, forced override under operator responsibility, and clarified adult/child capacity handling.

= 1.3.22 =
* Recommended update: enhances Frontdesk check-in workflow with interactive confirmation, automatic transfer to In-House Guests, reversible check-in, and clear visual distinction between vacant and occupied units in Housekeeping Express.

= 1.3.21 =
* Recommended update: adds dedicated Camping & Parcels management module, financial collection reports, checkout confirmation flow, and enhanced live guest search in reservation and check-in forms.

= 1.3.20 =
* Recommended update: enhances WordPress admin submenu with single-line labels, intuitive iconography, and thematic dividers, plus standardizes DD/MM/YYYY date formatting.

= 1.3.19 =
* Recommended update: fixes false-positive missing tariff alert on active units and refines upcoming tariff expiration warnings in the WordPress dashboard.

= 1.3.18 =
* Recommended update: adds "Salud de Tarifas" and "Radar Semanal y Cobranzas" widgets to complete a 3-column operational cockpit in WordPress dashboard, automated rate audit alerts, and 7-day arrival and frontdesk balance projection.

= 1.3.17 =
* Recommended update: adds WordPress 7.1.2 compatibility, daily frontdesk operational view, dashboard announcement widget, refined admin menu ordering, and email deliverability stats enhancements.

= 1.3.16 =
* Recommended update: adds real-time email deliverability dashboard, multi-template demonstration sender, formatted check-in instruction emails, and WordPress admin deep links for new booking alerts.

= 1.3.14 =
* Recommended update: fixes line break preservation in payment instructions and multiline administrative proxy requests.

= 1.3.13 =
* Recommended update: enhances carousel arrows display on third-party themes, enforces continuous rate coverage, and refines date help tips and checkout options.

= 1.3.12 =
* Full payment (100%) toggle for Bank Transfer and Mercado Pago, dynamic checkout payment options, and enhanced Passenger Book error diagnostics.

= 1.3.11 =
* Subtle Booking Fácil branding badges with full white-label toggle support via Elementor, shortcode parameter, and admin settings.

= 1.3.10 =
* Dynamic in-use amenity filtering for public search form and search form UI refinements.

= 1.3.9 =
* Adds structured column headers, searchable visual icon selector with 44 monochrome SVG amenities, and accommodation unit live card preview.

= 1.3.8 =
* Enhances availability search by recommending alternative seasons and available date ranges per accommodation unit when requested dates are unavailable.

= 1.3.7 =
* Fixes payment methods loading for guest reservations, allowing public visitors to see Bank Transfer and Mercado Pago options as configured by the property.

= 1.3.6 =
* Adds advanced filter styling controls to Elementor and fixes dark theme contrast and progress bar rendering on the SaaS License admin page.

= 1.3.5 =
* Adds modal overlay for search results and checkout, 3-column responsive grid, and native Google Tag Manager / GA4 eCommerce dataLayer conversion tracking.

= 1.3.4 =
* Adds brand color customization controls and interactive backdrop blur slider to the Elementor search widget.

= 1.3.3 =
* Mobile responsiveness enhancements for the Elementor search widget, full-width search button, balanced price filter inputs, and pre-check-in display fix.

= 1.3.2 =
* Major UI and data enhancement for the Passenger Book (Ley 18.828) and Booking Occupants: 5 themed blocks, vehicle brand/plate tracking, contact phones, provinces, and timezone date handling fixes.

= 1.3.1 =
* Enhances Setup Wizard diagnostics, unit-level rate status detection (active vs. expired), Elementor page builder shortcode detection, and admin UI improvements.

= 1.3.0 =
* Adds manual passenger registration for campsites/parcels, multiple notification emails, dedicated Mercado Pago email setting, and reservation modal UI fixes.

= 1.2.15 =
* Adds passenger/occupant registration, pre-check-in, and passenger book reporting to comply with local lodging regulations.

= 1.2.14 =
* Addresses WordPress.org review feedback: shortcode examples no longer reference remote images; all localized JS objects use the plugin prefix.

= 1.2.13 =
* Fixes remote asset call warnings and updates JavaScript global variable naming to comply with WordPress.org review requirements.

= 1.2.12 =
* Fixes administrative styles and scripts on plugin submenu pages.

= 1.2.11 =
* Recommended update with directory metadata, security, and external service documentation improvements.
