=== BookingFacil Reservations for Accommodations ===
Contributors: pabloaronnabookingfacil
Tags: booking, reservations, accommodation, camping, campsite, parcels, payments, saas
Requires at least: 5.8
Tested up to: 7.1.2
Requires PHP: 7.4
Stable tag: 1.3.22
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Accept online reservations for accommodations and campsites. Manage rates, parcel occupancy, payments, and confirmations from WordPress.

== Description ==

BookingFacil Reservations for Accommodations connects WordPress lodging and tourism websites with the BookingFacil SaaS platform. It lets property owners manage accommodation units (cabins, apartments, hotel rooms), campsite parcels, rates, availability, guest stays, and payment settings from WordPress.

Features include:

* Accommodation unit, rate, and calendar availability management for cabins, hotels, and rentals.
* Dedicated Camping & Parcel Management: operational frontdesk module to register campers, assign pitches/dorms, track vehicle license plates, and monitor real-time parcel occupancy.
* Campsite Cash Flow & Collection Reports: support for partial deposits, pay-on-arrival, stay settlement, and date-filtered revenue breakdowns.
* Reservations, booking blocks, and guest CRM with instant D.N.I. and name autocomplete search.
* Mercado Pago integration for online payments (with 100% and partial deposit modes).
* Shortcodes to display a search form and accommodation catalog on any page.
* Housekeeping reporting and daily frontdesk cockpit.
* Discount coupons and multi-rate configuration.

== Installation ==

1. Upload the plugin folder to `/wp-content/plugins/`, or install the ZIP through the WordPress Plugins screen.
2. Activate the plugin through the WordPress Plugins screen.
3. Go to “BookingFacil > License” and follow the steps to connect the site to the BookingFacil service.
4. Configure your property in “BookingFacil > Settings”.

== Frequently Asked Questions ==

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
