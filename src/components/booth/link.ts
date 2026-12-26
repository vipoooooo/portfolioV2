export const BOOTH_PATH = "/booth";
/** Where the booth is a page of its own, short enough for the sign. */
export const BOOTH_LINK = `${window.location.host}${BOOTH_PATH}`;

/** Puts the link to the booth on the clipboard, and tells whether that worked. */
export const copyLink = async () => {
  try {
    await navigator.clipboard.writeText(`${window.location.origin}${BOOTH_PATH}`);
    return true;
  } catch {
    // Not allowed, or an old browser.
    return false;
  }
};
