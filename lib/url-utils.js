const TRACKING_PORTS = new Map([
  ["http:", "80"],
  ["https:", "443"]
]);

function getSingleUrlCandidate(input) {
  if (typeof input !== "string") {
    return null;
  }

  const value = input.trim();
  if (!value) {
    return null;
  }

  if (!/^https?:\/\//i.test(value)) {
    return null;
  }

  if (/\s/.test(value)) {
    return null;
  }

  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return null;
    }
    return value;
  } catch (error) {
    return null;
  }
}

function normalizeUrl(input) {
  const candidate = getSingleUrlCandidate(input);
  if (!candidate) {
    return null;
  }

  const url = new URL(candidate);
  url.hostname = url.hostname.toLowerCase();

  const defaultPort = TRACKING_PORTS.get(url.protocol);
  if (defaultPort && url.port === defaultPort) {
    url.port = "";
  }

  if (!url.pathname) {
    url.pathname = "/";
  }

  url.hash = "";
  return url.toString();
}

function splitExcludedEntry(entry) {
  const value = String(entry || "").trim().toLowerCase();
  if (!value) {
    return null;
  }

  const portIndex = value.lastIndexOf(":");
  if (portIndex > -1 && value.indexOf(":") === portIndex && /^[0-9]+$/.test(value.slice(portIndex + 1))) {
    return {
      host: value.slice(0, portIndex),
      port: value.slice(portIndex + 1)
    };
  }

  return {
    host: value,
    port: ""
  };
}

function isIpv4(host) {
  return /^\d{1,3}(\.\d{1,3}){3}$/.test(host);
}

function matchesExcludedDomain(urlValue, excludedDomains) {
  let parsed;
  try {
    parsed = new URL(urlValue);
  } catch (error) {
    return false;
  }

  const host = parsed.hostname.toLowerCase();
  const port = parsed.port;

  for (const rawEntry of excludedDomains || []) {
    const entry = splitExcludedEntry(rawEntry);
    if (!entry) {
      continue;
    }

    if (entry.port && entry.port !== port) {
      continue;
    }

    if (isIpv4(entry.host)) {
      if (entry.host === host) {
        return true;
      }
      continue;
    }

    if (host === entry.host || host.endsWith(`.${entry.host}`)) {
      return true;
    }
  }

  return false;
}

function escapeMarkdownText(text) {
  return String(text || "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/([\\[\]\(\)])/g, "\\$1");
}

function buildMarkdownLink(text, url) {
  return `[${escapeMarkdownText(text)}](${url})`;
}

module.exports = {
  buildMarkdownLink,
  escapeMarkdownText,
  getSingleUrlCandidate,
  matchesExcludedDomain,
  normalizeUrl
};
