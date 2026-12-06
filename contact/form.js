const form = document.querySelector("#contact-form");

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const fields = new FormData(form);
  const subject = "Paper & Batch contact";
  const body = [
    `Name: ${fields.get("name").trim()}`,
    `Email: ${fields.get("email").trim()}`,
    "",
    fields.get("message").trim().replace(/\r?\n/g, "\r\n"),
  ].join("\r\n");
  window.location.href = `mailto:info@infontic.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
});

form.hidden = false;
