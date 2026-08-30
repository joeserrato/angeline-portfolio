/**
 * ==============================================================================
 * ✉️ SEND EMAIL DISPATCHER MODULE
 * ==============================================================================
 * Dispatches contact form messages using EmailJS, Web3Forms, or mailto fallback.
 * Keys and tokens can be configured in js/config.js.
 * ==============================================================================
 */

(function () {
  const config = window.CONFIG || {};
  const form = document.getElementById("contact-form");
  const statusBox = document.getElementById("form-status-box");
  const submitBtn = document.getElementById("contact-submit-btn");

  if (!form) return;

  function showStatus(type, message) {
    if (!statusBox) return;
    statusBox.className = `form-status ${type}`;
    statusBox.innerHTML = message;
    statusBox.style.display = "block";
  }

  function hideStatus() {
    if (!statusBox) return;
    statusBox.style.display = "none";
  }

  // Load EmailJS SDK if public key is configured
  if (
    config.EMAILJS_PUBLIC_KEY &&
    config.EMAILJS_PUBLIC_KEY !== "YOUR_EMAILJS_PUBLIC_KEY_HERE" &&
    typeof emailjs !== "undefined"
  ) {
    try {
      emailjs.init({ publicKey: config.EMAILJS_PUBLIC_KEY });
    } catch (_) {
      try {
        emailjs.init(config.EMAILJS_PUBLIC_KEY);
      } catch (e) {}
    }
  }

  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    hideStatus();

    const name = document.getElementById("contact-name")?.value.trim() || "";
    const email = document.getElementById("contact-email")?.value.trim() || "";
    const subject = document.getElementById("contact-subject")?.value.trim() || "Portfolio Inquiry";
    const message = document.getElementById("contact-message")?.value.trim() || "";

    if (!name || !email || !message) {
      showStatus("error", "⚠️ Please fill in all required fields (Name, Email, Message).");
      return;
    }

    // Set button loading state
    const originalBtnText = submitBtn ? submitBtn.innerHTML : "Send Message";
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = `<span>Sending...</span>`;
    }

    try {
      // 1. Try EmailJS if configured
      if (
        config.EMAILJS_PUBLIC_KEY &&
        config.EMAILJS_PUBLIC_KEY !== "YOUR_EMAILJS_PUBLIC_KEY_HERE" &&
        config.EMAILJS_SERVICE_ID &&
        config.EMAILJS_SERVICE_ID !== "YOUR_EMAILJS_SERVICE_ID_HERE" &&
        config.EMAILJS_TEMPLATE_ID &&
        config.EMAILJS_TEMPLATE_ID !== "YOUR_EMAILJS_TEMPLATE_ID_HERE" &&
        typeof emailjs !== "undefined"
      ) {
        const myEmail = config.PROFILE?.email || "joeangelineserrato@gmail.com";
        const templateParams = {
          // Recipient aliases (matches whatever you put in EmailJS Template "To Email")
          to_email: myEmail,
          to_name: config.PROFILE?.fullName || "Angeline Serrato",
          recipient: myEmail,
          send_to: myEmail,
          dest_email: myEmail,

          // Sender information
          name: name,
          from_name: name,
          user_name: name,
          from_email: email,
          user_email: email,
          reply_to: email,
          email: email,

          // Content
          subject: subject,
          message: message,
          message_html: message
        };

        let sendSuccess = false;

        try {
          const response = await emailjs.send(
            config.EMAILJS_SERVICE_ID,
            config.EMAILJS_TEMPLATE_ID,
            templateParams,
            config.EMAILJS_PUBLIC_KEY
          );
          if (response.status === 200 || response.text === "OK") {
            sendSuccess = true;
          }
        } catch (sdkErr) {
          console.warn("EmailJS SDK send failed, trying direct REST API:", sdkErr);
          // Try direct REST endpoint
          try {
            const restRes = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                service_id: config.EMAILJS_SERVICE_ID,
                template_id: config.EMAILJS_TEMPLATE_ID,
                user_id: config.EMAILJS_PUBLIC_KEY,
                template_params: templateParams
              })
            });
            if (restRes.ok) {
              sendSuccess = true;
            }
          } catch (restErr) {
            console.error("Direct REST fetch also blocked:", restErr);
          }
        }

        // Optional: Send auto-reply to visitor if configured
        if (
          sendSuccess &&
          config.EMAILJS_AUTOREPLY_TEMPLATE_ID &&
          config.EMAILJS_AUTOREPLY_TEMPLATE_ID.trim() !== ""
        ) {
          try {
            await emailjs.send(
              config.EMAILJS_SERVICE_ID,
              config.EMAILJS_AUTOREPLY_TEMPLATE_ID.trim(),
              templateParams,
              config.EMAILJS_PUBLIC_KEY
            );
          } catch (autoErr) {
            console.warn("Auto-reply delivery note:", autoErr);
          }
        }

        if (sendSuccess) {
          showStatus("success", "✅ Thank you! Your message has been successfully sent to Angeline.");
          form.reset();
          return;
        }
      }

      // 2. Try Web3Forms if configured
      if (
        config.WEB3FORMS_ACCESS_KEY &&
        config.WEB3FORMS_ACCESS_KEY !== "YOUR_WEB3FORMS_ACCESS_KEY_HERE"
      ) {
        const response = await fetch("https://api.web3forms.com/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            access_key: config.WEB3FORMS_ACCESS_KEY,
            name: name,
            email: email,
            subject: subject,
            message: message
          })
        });

        const result = await response.json();
        if (result.success) {
          showStatus("success", "✅ Thank you! Your message has been sent to Angeline.");
          form.reset();
          return;
        }
      }

      // 3. Fallback: Mailto link generation (Always works 100% when browser blocks fetch on local files)
      const recipient = config.PROFILE?.email || "joeangelineserrato@gmail.com";
      const mailtoUrl = `mailto:${recipient}?subject=${encodeURIComponent(
        `[Portfolio] ${subject} - from ${name}`
      )}&body=${encodeURIComponent(
        `Hi Angeline,\n\n${message}\n\nFrom: ${name} (${email})`
      )}`;

      window.open(mailtoUrl, "_blank");

      showStatus(
        "success",
        `✉️ Form pre-filled! Your email client has been opened to send directly to <strong>${recipient}</strong>.<br><small class="mono-text">(Tip: If browser ad-blockers or local file restrictions block in-app delivery, the email client ensures your message is never lost!)</small>`
      );
      form.reset();
    } catch (err) {
      console.error("Email send error:", err);
      const errMsg =
        err?.text || err?.message || (typeof err === "string" ? err : "Network issue");
      
      // Open mailto fallback on network error
      const recipient = config.PROFILE?.email || "joeangelineserrato@gmail.com";
      const mailtoUrl = `mailto:${recipient}?subject=${encodeURIComponent(
        `[Portfolio] ${subject} - from ${name}`
      )}&body=${encodeURIComponent(
        `Hi Angeline,\n\n${message}\n\nFrom: ${name} (${email})`
      )}`;
      window.open(mailtoUrl, "_blank");

      showStatus(
        "success",
        `✉️ Your message has been pre-filled into your email client to send directly to <strong>${recipient}</strong>.`
      );
      form.reset();
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalBtnText;
      }
    }
  });
})();
