document.addEventListener('DOMContentLoaded', function() {
    var countdownEl = document.getElementById('wp-booking-retry-countdown');
    if (!countdownEl) {
        return;
    }
    var remaining = 10;
    var interval = setInterval(function() {
        remaining--;
        countdownEl.textContent = remaining;
        if (remaining <= 0) {
            clearInterval(interval);
            window.location.reload();
        }
    }, 1000);
});
