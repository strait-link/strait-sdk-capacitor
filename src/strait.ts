import type { PluginListenerHandle } from '@capacitor/core';

/** One link the app received (B9): the same shape as @straitlink/react-native. */
export interface LinkEvent {
  /** Unique per open; also the id Strait records this open under. */
  id: string;
  /** direct = the app was opened by a link; deferred = link tapped before install. */
  kind: 'direct' | 'deferred';
  /** app_link · custom_scheme · install_referrer · fingerprint · clipboard. */
  route: 'app_link' | 'custom_scheme' | 'install_referrer' | 'fingerprint' | 'clipboard';
  /** What the app was doing when the link arrived. */
  appState: 'closed' | 'background' | 'foreground';
  matched: boolean;
  /** Why it didn't match: not_found, expired, password_protected, network, no_match, unavailable, … */
  reason?: string;
  /** The URL the OS gave the app (direct links). */
  rawUrl?: string;
  /** The destination to navigate to. */
  url?: string;
  path?: string;
  params?: Record<string, string>;
  linkId?: string;
  /** Deferred links only: the referral code the tap carried (preview, B21). */
  referralCode?: string;
  /** Time spent resolving, ms. */
  ms: number;
  at: number;
}

/** A link just arrived and is being resolved: show a loading state until the LinkEvent with the same id. */
export interface LinkStart {
  id: string;
  kind: 'direct' | 'deferred';
  appState: 'closed' | 'background' | 'foreground';
  rawUrl?: string;
  at: number;
}

export type DeviceClass = 'phone' | 'tablet';

/** One setup check (contract B23, the same ids and wording in every Strait SDK). */
export interface DoctorFinding {
  id: string;
  severity: 'ok' | 'warn' | 'error';
  title: string;
  /** What to do; empty for `ok`. */
  fix: string;
}

/** Store sheet options (same names as @straitlink/react-native). */
export interface StoreSheetOptions {
  /** Android: the app to install. Default: the workspace's Android package from Strait. */
  androidPackage?: string;
  /** Android: a Play custom store listing name. */
  listing?: string;
  /** Android: false skips Play's inline half-sheet. Default true. */
  inline?: boolean;
  /** iPhone: the app to install. Default: the workspace's App Store ID from Strait. */
  appStoreId?: string;
  providerToken?: string;
  customProductPageId?: string;
  /** iPhone: the full product page (default) or a small card at the bottom. */
  style?: 'product_page' | 'overlay';
}

export interface StoreSheetResult {
  opened: boolean;
  /** inline_install | market | web | product_page | overlay | none */
  method: string;
  clickId?: string;
  linkId?: string;
  /** Android: the Play Install Referrer sent. */
  referrer?: string;
  /** not_found, expired, offline, no_package, no_app_store_id, not_shown, unavailable… */
  reason?: string;
}

export interface DoctorReport {
  /** No `error` finding. */
  ok: boolean;
  findings: DoctorFinding[];
}

export interface CreateStraitConfig {
  /** Your workspace's publishable key (`st_pub_live_…`), Dashboard → Get started. Never the secret key. */
  publishableKey: string;
  /** Your workspace's link domain, e.g. https://<your-handle>.strait.link */
  endpoint: string;
  /** Extra hosts that serve your short links (custom domains, old `<x>.page.link`). */
  linkHosts?: string[];
  /**
   * Ask first (DPDP / GDPR): until the app calls `setEnabled`, Strait is off (as after `setEnabled(false)`:
   * nothing reported or queued, no tap id kept, `isEnabled()` false), and a switch that can't be read also
   * counts as off. The stored answer always wins. Default false: on until `setEnabled(false)`.
   */
  waitForConsent?: boolean;
  /**
   * J15 (contract B30): the app is older than the minimum version the workspace set for this OS (your developer
   * page) for a link it opened. The link is not handed to onLink (the old app would land on the wrong page); this
   * runs instead, for every such link: show your "please update" screen and open `storeUrl`. Left out = the plugin's
   * own sheet, once per launch (iOS: StraitSDK's App Store sheet; Android: a dialog with a Google Play button).
   * The link is kept for a day and reaches onLink on the first start() after the update.
   */
  onUpdateRequired?: (info: UpdateRequiredInfo) => void;
}

/** What `onUpdateRequired` gets (same shape as @straitlink/react-native). */
export interface UpdateRequiredInfo {
  /** The running app's version (Android versionName, iOS CFBundleShortVersionString). */
  appVersion: string;
  /** The oldest version the workspace accepts for this OS. */
  minVersion: string;
  /** Where to update (App Store / Google Play; https only). Android: the app's Play page when the workspace gave none. */
  storeUrl?: string;
  /** The link that was not opened. */
  url?: string;
}

export interface TrackEventExtra {
  value?: number;
  currency?: string;
  linkId?: string;
  clickId?: string;
  /** Your id for this conversion, e.g. the order id (1-64 of A-Z a-z 0-9 _ . : -). Stored once (B13a). */
  eventId?: string;
}

/** The native side (Android: StraitPlugin.java over strait-sdk-android; iOS: StraitPlugin.swift over StraitSDK). */
export interface StraitNativePlugin {
  start(options: { publishableKey: string; endpoint: string; linkHosts: string[]; waitForConsent?: true; updateHook?: true }): Promise<void>;
  checkDeferred(): Promise<LinkEvent>;
  trackEvent(options: { name: string } & TrackEventExtra): Promise<{ accepted: boolean }>;
  pendingOpenReports(): Promise<{ count: number }>;
  flushOpenReports(): Promise<void>;
  deviceClass(): Promise<{ deviceClass?: DeviceClass }>;
  doctor(): Promise<DoctorReport>;
  openStoreSheet(options: { url: string } & StoreSheetOptions): Promise<StoreSheetResult>;
  setEnabled(options: { enabled: boolean }): Promise<void>;
  isEnabled(options?: { waitForConsent: true }): Promise<{ enabled: boolean }>;
  setUserId(options: { id: string | null }): Promise<void>;
  addListener(event: 'link', cb: (e: LinkEvent) => void): Promise<PluginListenerHandle>;
  addListener(event: 'linkStart', cb: (s: LinkStart) => void): Promise<PluginListenerHandle>;
  addListener(event: 'updateRequired', cb: (info: UpdateRequiredInfo) => void): Promise<PluginListenerHandle>;
}

export interface Strait {
  /** Reads the launch link, listens for new ones, runs the deferred check once per install. */
  start(): Promise<void>;
  /** Every link event, including ones that happened before you subscribed. Returns an unsubscribe. */
  onLink(cb: (event: LinkEvent) => void): () => void;
  /** A link just arrived and is being resolved (for a loading state). Returns an unsubscribe. */
  onLinkStart(cb: (start: LinkStart) => void): () => void;
  /** Re-run the deferred check now (debugging); doesn't touch the once-per-install flag. */
  checkDeferred(): Promise<LinkEvent>;
  /** Conversion / revenue event, on the tap of the last attributed open (≤7 days, B15). True when accepted. */
  trackEvent(name: string, extra?: TrackEventExtra): Promise<boolean>;
  /** Open reports saved while offline, waiting to be sent (debugging). */
  pendingOpenReports(): Promise<number>;
  /** Send saved open reports now (also happens on start and on resume). */
  flushOpenReports(): Promise<void>;
  /** What the app runs on, as sent with open reports (B14): iPad / sw600dp = tablet. */
  deviceClass(): Promise<DeviceClass | undefined>;
  /**
   * Setup check for debug builds (B23): key, endpoint, and whether your link domain's
   * assetlinks.json / apple-app-site-association lists this app (Android: also this build's
   * signing certificate). Call after start(). Never throws.
   */
  doctor(): Promise<DoctorReport>;
  /**
   * Store sheet: open the app store inside your app for one of your short links (an app you
   * want people to install), keeping the deep link through the install. Never throws.
   */
  openStoreSheet(url: string, options?: StoreSheetOptions): Promise<StoreSheetResult>;
  /**
   * Opt-out switch for consent flows (default on, kept on the phone across launches by the native SDK).
   * Off: no open reports, no events, no deferred or clipboard matching, nothing remembered; reports saved
   * earlier and the remembered tap are deleted. A link that carries its own destination still reaches
   * onLink; a short link is looked up through /v1/lookup, which records nothing (no tap, no open, no tap
   * id), so it still routes (`reason: 'disabled'` only if that lookup fails). Back on: sending resumes, and
   * a first-launch check skipped while off runs now. Works before start(): call it first on a consent screen.
   */
  setEnabled(enabled: boolean): Promise<void>;
  /** The opt-out switch's current value (see setEnabled). True when it can't be read (false with `waitForConsent`). */
  isEnabled(): Promise<boolean>;
  /**
   * Your own user id, after your sign-in (contract B27): later trackEvent calls carry it to your app.event
   * webhook (`userId`, `userIdHashed`), so you can join Strait events to your users. The native SDK hashes an
   * email or phone number on the phone (SHA-256) before anything is sent. Memory only: call it again when the
   * app starts with a user already signed in, and `setUserId(null)` on sign-out. Ignored while switched off
   * (setEnabled(false) also clears it). Works before start(). Never throws.
   */
  setUserId(id: string | null): Promise<void>;
  /** Stop delivering events to this object. */
  stop(): void;
}

export function createStrait(config: CreateStraitConfig, native: StraitNativePlugin): Strait {
  const key = config.publishableKey ?? '';
  if (!key.startsWith('st_pub_')) {
    throw new TypeError(
      'Strait: use your publishable key (st_pub_…, Dashboard → Get started). A secret key must never ship inside an app.',
    );
  }
  const events: LinkEvent[] = [];
  const linkCbs = new Set<(e: LinkEvent) => void>();
  const startCbs = new Set<(s: LinkStart) => void>();
  const each = <T>(cbs: Set<(x: T) => void>, x: T) => {
    for (const cb of [...cbs]) {
      try {
        cb(x);
      } catch {
        // an app's handler must not stop the others
      }
    }
  };
  // Subscribe before start(), so the link that launched the app is never missed.
  const handles = [
    native.addListener('link', (e) => {
      events.push(e);
      each(linkCbs, e);
    }),
    native.addListener('linkStart', (s) => each(startCbs, s)),
  ];
  const onUpdate = config.onUpdateRequired;
  if (typeof onUpdate === 'function') {
    handles.push(
      native.addListener('updateRequired', (i) => {
        const info: UpdateRequiredInfo = { appVersion: String(i?.appVersion ?? ''), minVersion: String(i?.minVersion ?? '') };
        if (typeof i?.storeUrl === 'string' && i.storeUrl.startsWith('https://')) info.storeUrl = i.storeUrl;
        if (typeof i?.url === 'string' && i.url !== '') info.url = i.url;
        each(new Set([onUpdate]), info);
      }),
    );
  }
  // On the web there is no native plugin, so these reject: start() already copes, a client never started must too.
  for (const h of handles) h.catch(() => {});
  let started: Promise<void> | undefined;
  /** Sent to the native side only when on, so the calls without it stay as before. */
  const ask = config.waitForConsent === true ? { waitForConsent: true as const } : undefined;
  const hook = typeof onUpdate === 'function' ? { updateHook: true as const } : undefined;
  const safe = async <T>(fn: () => Promise<T>, fallback: T): Promise<T> => {
    try {
      return await fn();
    } catch {
      return fallback;
    }
  };

  return {
    start() {
      started ??= safe(async () => {
        await Promise.all(handles);
        await native.start({ publishableKey: key, endpoint: config.endpoint, linkHosts: config.linkHosts ?? [], ...ask, ...hook });
      }, undefined);
      return started;
    },
    onLink(cb) {
      linkCbs.add(cb);
      for (const e of [...events]) each(new Set([cb]), e);
      return () => linkCbs.delete(cb);
    },
    onLinkStart(cb) {
      startCbs.add(cb);
      return () => startCbs.delete(cb);
    },
    checkDeferred: () =>
      safe(() => native.checkDeferred(), {
        id: '', kind: 'deferred', route: 'fingerprint', appState: 'foreground',
        matched: false, reason: 'unavailable', ms: 0, at: Date.now(),
      } as LinkEvent),
    trackEvent: (name, extra = {}) =>
      safe(async () => {
        // Native getString() reads a number as missing: send a plain-JS number order id as its string (B13a).
        const eventId = extra.eventId != null && extra.eventId !== '' ? { eventId: String(extra.eventId) } : {};
        return (await native.trackEvent({ name, ...extra, ...eventId })).accepted === true;
      }, false),
    pendingOpenReports: () => safe(async () => (await native.pendingOpenReports()).count ?? 0, 0),
    flushOpenReports: () => safe(() => native.flushOpenReports(), undefined),
    deviceClass: () => safe(async () => (await native.deviceClass()).deviceClass, undefined),
    doctor: () => safe(() => native.doctor(), { ok: false, findings: [] } as DoctorReport),
    openStoreSheet: (url, options = {}) =>
      safe(() => native.openStoreSheet({ url, ...options }), { opened: false, method: 'none', reason: 'unavailable' } as StoreSheetResult),
    setEnabled: (enabled) => safe(() => native.setEnabled({ enabled: enabled === true }), undefined),
    isEnabled: () => safe(async () => (await (ask ? native.isEnabled(ask) : native.isEnabled())).enabled !== false, !ask),
    setUserId: (id) => safe(() => native.setUserId({ id: typeof id === 'string' ? id : null }), undefined),
    stop() {
      linkCbs.clear();
      startCbs.clear();
      for (const h of handles) void h.then((x) => x.remove()).catch(() => {});
    },
  };
}
