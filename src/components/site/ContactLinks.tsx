import React from "react";
import { contact } from "../../data/portfolio.data";

const ContactLinks: React.FC = () => (
  <>
    <a href={`mailto:${contact.email}`}>{contact.email}</a>
    <a href={contact.linkedin}>LinkedIn</a>
    <a href={contact.telegram}>Telegram</a>
  </>
);

export default ContactLinks;
