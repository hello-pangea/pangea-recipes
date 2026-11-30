import {
  chromium,
  type Browser,
  type BrowserContext,
  type Page,
  type Response,
} from 'playwright-chromium';

const AD_SERVING_DOMAINS = [
  'doubleclick.net',
  'adservice.google.com',
  'googlesyndication.com',
  'googletagservices.com',
  'googletagmanager.com',
  'google-analytics.com',
  'adsystem.com',
  'adservice.com',
  'adnxs.com',
  'ads-twitter.com',
  'facebook.net',
  'fbcdn.net',
  'amazon-adsystem.com',
];

const BLOCKED_RESOURCE_TYPES = new Set(['image', 'media']);

/** How long to give a bot challenge (e.g. Cloudflare's "Just a moment...") to pass by itself */
const CHALLENGE_TIMEOUT_MS = 15_000;

/** Statuses that sites without a challenge page use to turn away bots */
const BLOCKED_STATUSES = new Set([401, 403, 429]);

let browser: Browser | undefined = undefined;
let browserContext: BrowserContext | undefined = undefined;
let browserContextPromise: Promise<BrowserContext> | undefined = undefined;

/**
 * The browser's own user agent, minus the "HeadlessChrome" token that headless mode adds.
 */
const getUserAgent = async (launchedBrowser: Browser) => {
  const context = await launchedBrowser.newContext();

  try {
    const page = await context.newPage();
    const userAgent = await page.evaluate(() => navigator.userAgent);

    return userAgent.replace('HeadlessChrome/', 'Chrome/');
  } finally {
    await context.close();
  }
};

const launchBrowserContext = async () => {
  const newBrowser = await chromium.launch({
    headless: true,
    // Use the full Chromium build in Chrome's new headless mode rather than chromium-headless-shell,
    // which is far easier for bot detection to fingerprint
    channel: 'chromium',
    // Shutdown is owned by close-with-grace (see index.ts). If Playwright also handled these
    // signals it would kill Chromium immediately, breaking in-flight imports and shutdownBrowser.
    handleSIGINT: false,
    handleSIGTERM: false,
    handleSIGHUP: false,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-accelerated-2d-canvas',
      '--no-first-run',
      '--no-zygote',
      // '--single-process',
      '--disable-gpu',
      // Hides navigator.webdriver, which flags the browser as automated
      '--disable-blink-features=AutomationControlled',
    ],
  });

  // If Chromium crashes or is closed, drop the stale references so the next import relaunches it
  newBrowser.on('disconnected', () => {
    if (browser === newBrowser) {
      browser = undefined;
      browserContext = undefined;
    }
  });

  try {
    const newBrowserContext = await newBrowser.newContext({
      // Must match the real browser: a UA that disagrees with Chromium's client hints and JS
      // fingerprint is a strong bot signal
      userAgent: await getUserAgent(newBrowser),
      locale: 'en-US',
      viewport: { width: 1280, height: 800 },
    });

    // Don't load media files or ads
    await newBrowserContext.route('**/*', (route, request) => {
      if (BLOCKED_RESOURCE_TYPES.has(request.resourceType())) {
        return route.abort();
      }

      const hostname = new URL(request.url()).hostname;

      if (AD_SERVING_DOMAINS.some((domain) => hostname.includes(domain))) {
        return route.abort();
      }

      return route.continue();
    });

    browser = newBrowser;
    browserContext = newBrowserContext;

    return newBrowserContext;
  } catch (error) {
    await newBrowser.close().catch(() => undefined);

    throw error;
  }
};

/**
 * Returns a shared browser context, (re)launching Chromium if it isn't running.
 */
export const getBrowserContext = async () => {
  if (browser?.isConnected() && browserContext) {
    return browserContext;
  }

  browserContextPromise ??= launchBrowserContext().finally(() => {
    browserContextPromise = undefined;
  });

  return await browserContextPromise;
};

export const shutdownBrowser = async () => {
  const currentBrowser = browser;

  browser = undefined;
  browserContext = undefined;

  // Closing the browser also closes its contexts
  if (currentBrowser?.isConnected()) {
    await currentBrowser.close();
  }
};

const isChallengeResponse = (response: Response | null) =>
  response?.headers()['cf-mitigated'] === 'challenge';

/** The site answered with a bot challenge or a refusal instead of the page. */
export class PageBlockedError extends Error {
  constructor() {
    super('The website blocked the browser');
    this.name = 'PageBlockedError';
  }
}

const createPageBlockedError = () => new PageBlockedError();

/**
 * Navigates to a url like `page.goto`, but waits for a bot challenge to pass by itself, and throws
 * a `PageBlocked` error rather than returning a challenge or block page.
 */
export const gotoPage = async (
  page: Page,
  url: string,
  options?: { waitUntil?: 'load' | 'domcontentloaded' },
) => {
  const waitUntil = options?.waitUntil ?? 'load';

  let documentResponse = await page.goto(url, { waitUntil });

  if (isChallengeResponse(documentResponse)) {
    // Once the challenge passes (it can take a few attempts), it reloads the page with the real content
    const onResponse = (response: Response) => {
      if (response.request().isNavigationRequest() && response.frame() === page.mainFrame()) {
        documentResponse = response;
      }
    };

    page.on('response', onResponse);

    try {
      const deadline = Date.now() + CHALLENGE_TIMEOUT_MS;

      while (isChallengeResponse(documentResponse)) {
        const timeout = deadline - Date.now();

        if (timeout <= 0) {
          throw createPageBlockedError();
        }

        await page.waitForEvent('domcontentloaded', { timeout }).catch(() => {
          throw createPageBlockedError();
        });
      }
    } finally {
      page.off('response', onResponse);
    }

    await page.waitForLoadState(waitUntil);
  }

  if (documentResponse && BLOCKED_STATUSES.has(documentResponse.status())) {
    throw createPageBlockedError();
  }

  return documentResponse;
};

export const browserService = { getBrowserContext, gotoPage, shutdownBrowser };
