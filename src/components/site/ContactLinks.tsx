import React from "react";
import { contact } from "../../data/portfolio.data";

const ContactLinks: React.FC = () => (
  <>
    <a href={`mailto:${contact.email}`}>{contact.email}</a>
    <a href={contact.linkedin}>LinkedIn</a>
    <a href={contact.telegram}>Telegram</a>
    {/* A full page load, so each site starts clean. */}
    <a href="/legacy">Legacy version</a>
  </>
);

export default ContactLinks;
