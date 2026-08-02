/**
 * Integration Page - Copy Shortcodes to Clipboard.
 *
 * @package bookingfacil-reservas
 */

document.addEventListener('DOMContentLoaded', function () {
  const copyButtons = document.querySelectorAll('.wp-booking-copy-btn');
  const feedback = document.getElementById('wp-booking-copy-feedback');
  if (copyButtons.length === 0) return;
  copyButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      const targetId = btn.getAttribute('data-target');
      const targetEl = document.getElementById(targetId);
      if (!targetEl) return;
      const textToCopy = targetEl.textContent.trim();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(textToCopy).then(function () {
          showFeedback();
          updateButtonText(btn, '✅ Copiado');
        }).catch(function (err) {
          fallbackCopy(textToCopy);
        });
      } else {
        fallbackCopy(textToCopy);
        showFeedback();
        updateButtonText(btn, '✅ Copiado');
      }
    });
  });
  function fallbackCopy(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
    } catch (err) {}
    document.body.removeChild(textarea);
  }
  function showFeedback() {
    if (!feedback) return;
    feedback.style.display = 'block';
    setTimeout(function () {
      feedback.style.display = 'none';
    }, 2500);
  }
  function updateButtonText(btn, newText) {
    const originalText = btn.textContent;
    btn.textContent = newText;
    setTimeout(function () {
      btn.textContent = originalText;
    }, 2000);
  }
});