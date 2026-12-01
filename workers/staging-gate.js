/**
 * Password gate for staging.uiorganized.com.
 *
 * Staging carries everything merged to main since the last release, so it is
 * not public. This Worker runs in front of the staging site's static assets
 * (wrangler.jsonc `env.staging`, with `run_worker_first: true`) and asks for
 * HTTP Basic Auth before serving any of them. Production declares no script
 * and stays an assets-only Worker.
 *
 * The password is the `STAGING_PASSWORD` Worker secret. CI copies it from the
 * GitHub repository secret of the same name on every staging deploy
 * (`wrangler deploy --env staging --secrets-file`, see
 * .github/actions/deploy-site). To rotate it, change the GitHub secret and
 * redeploy staging. Any username is accepted; only the password is checked.
 *
 * Fails closed: with no secret set, every request gets a 503, never the site.
 *
 * Plain JavaScript with no imports, so wrangler bundles it without installing
 * anything. The deploy runs from a directory that holds only the config, this
 * file and the assets.
 */

const REALM = "UI Organized staging";
const NO_INDEX = "noindex, nofollow";

export default {
  async fetch(request, env) {
    const expected = env.STAGING_PASSWORD;
    if (!expected) {
      return plain(503, "Staging is locked: this Worker has no STAGING_PASSWORD secret.");
    }

    if (!(await authorized(request.headers.get("Authorization"), expected))) {
      return plain(401, "Staging needs a password.", {
        "WWW-Authenticate": `Basic realm="${REALM}", charset="UTF-8"`,
      });
    }

    const response = await env.ASSETS.fetch(request);
    const headers = new Headers(response.headers);
    // A shared cache must never hand an authenticated response to someone who
    // sent no password. `private` keeps it in the viewer's own browser only.
    headers.set("Cache-Control", "private, no-cache");
    headers.set("X-Robots-Tag", NO_INDEX);
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  },
};

/** Does this `Authorization` header carry the staging password? */
async function authorized(header, expected) {
  const match = /^Basic\s+(\S+)\s*$/i.exec(header ?? "");
  if (!match) return false;

  let credentials;
  try {
    // atob yields one char per byte; decode those bytes as UTF-8, which is the
    // charset the challenge asks the browser to use.
    const bytes = Uint8Array.from(atob(match[1]), (char) => char.charCodeAt(0));
    credentials = new TextDecoder().decode(bytes);
  } catch {
    return false;
  }

  const colon = credentials.indexOf(":");
  if (colon === -1) return false;
  return sameSecret(credentials.slice(colon + 1), expected);
}

/**
 * Compares SHA-256 digests byte by byte without stopping early, so the time it
 * takes reveals neither the password's length nor how much of a guess was right.
 */
async function sameSecret(given, expected) {
  const encoder = new TextEncoder();
  const [left, right] = await Promise.all(
    [given, expected].map(async (value) => {
      return new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value)));
    }),
  );
  let difference = 0;
  for (let i = 0; i < left.length; i += 1) difference |= left[i] ^ right[i];
  return difference === 0;
}

function plain(status, message, extraHeaders = {}) {
  return new Response(`${message}\n`, {
    status,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Robots-Tag": NO_INDEX,
      ...extraHeaders,
    },
  });
}
