import { useState } from "react";
import { sendContactMessage } from "../../services/api.js";

/** Sends a message to the church office. The hidden "website" field traps bots. */
export default function ContactForm() {
  const [status, setStatus] = useState("");
  const [sending, setSending] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setSending(true);
    setStatus("Sending your message…");
    try {
      await sendContactMessage(Object.fromEntries(new FormData(form)));
      form.reset();
      setStatus("Your message has been sent to the church office.");
    } catch (error) {
      setStatus(error.message || "Your message could not be sent.");
    } finally {
      setSending(false);
    }
  }

  return (
    <form className="contact-form" onSubmit={submit}>
      <label>
        Name
        <input maxLength={150} name="name" placeholder="Your name" required type="text" />
      </label>
      <label>
        Email
        <input maxLength={254} name="email" placeholder="Your email" required type="email" />
      </label>
      <label>
        Message
        <textarea maxLength={10000} name="message" placeholder="How can we help?" required />
      </label>
      <label hidden>
        Website
        <input autoComplete="off" name="website" tabIndex={-1} />
      </label>
      <button className="btn btn--gold" disabled={sending} type="submit">
        Send Message
      </button>
      <p aria-live="polite" data-contact-status role="status">
        {status}
      </p>
    </form>
  );
}
