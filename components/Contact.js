"use client";

import { useEffect, useRef, useState } from "react";
import { drawStamp } from "./motifs";

// Every letter is a stamp: a to p as they are, q to z in negative.
function weave(ctx, text, size) {
  const letters = [...text.toLowerCase().normalize("NFD")].filter((c) => /[a-z0-9]/.test(c));
  const word = letters.length ? letters.slice(-196) : [..."olamilekan"];
  const n = Math.max(4, Math.ceil(Math.sqrt(word.length)));
  const edge = size * 0.035;
  const cell = (size - edge * 2) / n;
  ctx.fillStyle = "#131c56";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < n * n; i++) {
    const code = word[i % word.length].charCodeAt(0);
    const k = code >= 97 ? code - 97 : code - 48 + 3;
    const x = edge + (i % n) * cell;
    const y = edge + Math.floor(i / n) * cell;
    if (k >= 16) {
      ctx.fillStyle = "#dfe7f5";
      ctx.fillRect(x + cell * 0.03, y + cell * 0.03, cell * 0.94, cell * 0.94);
    }
    drawStamp(ctx, k, x + cell * 0.1, y + cell * 0.1, cell * 0.8, k >= 16 ? "#131c56" : "#dfe7f5", 0.04);
  }
  ctx.strokeStyle = "#dfe7f5";
  ctx.lineWidth = size * 0.006;
  ctx.setLineDash([size * 0.018, size * 0.01]);
  ctx.strokeRect(edge / 2, edge / 2, size - edge, size - edge);
  ctx.setLineDash([]);
}

export default function Contact({ email }) {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [sent, setSent] = useState(false);
  const canvas = useRef(null);
  const text = form.name + form.message;

  useEffect(() => {
    const el = canvas.current;
    el.width = el.height = 1080;
    weave(el.getContext("2d"), text, 1080);
  }, [text]);

  const field = (name) => ({
    name,
    value: form[name],
    onChange: (event) => setForm({ ...form, [name]: event.target.value }),
  });
  function submit(event) {
    event.preventDefault();
    const subject = encodeURIComponent(`Portfolio enquiry from ${form.name}`);
    const body = encodeURIComponent(`${form.message}\n\nFrom: ${form.name}\nReply to: ${form.email}`);
    window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
    setSent(true);
  }
  function keep() {
    canvas.current.toBlob((blob) => {
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "my-cloth.png";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  }

  return (
    <div className="ad-contact-grid">
      <form onSubmit={submit}>
        <label>
          Your name
          <input {...field("name")} autoComplete="name" required maxLength="100" />
        </label>
        <label>
          Your email
          <input {...field("email")} type="email" autoComplete="email" required maxLength="254" />
        </label>
        <label>
          Your message
          <textarea {...field("message")} rows="6" required maxLength="5000" />
        </label>
        <button className="ad-button" type="submit">Write the email</button>
        <p role="status">
          {sent
            ? "Your email app should open with the message ready. Send it from there."
            : "This opens your email app with the message ready to send."}
        </p>
      </form>
      <figure>
        <canvas ref={canvas} role="img" aria-label="A cloth pattern stamped from the letters you type" />
        <figcaption>
          <p>
            {text.trim()
              ? "Your words, one stamp per letter."
              : "This one spells Olamilekan. Start typing and it becomes yours."}
          </p>
          <button className="ad-button ad-quiet" type="button" onClick={keep}>Download the cloth</button>
        </figcaption>
      </figure>
    </div>
  );
}
