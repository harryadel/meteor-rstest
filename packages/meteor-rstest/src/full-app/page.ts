import type { Page } from 'playwright';

export interface MeteorPageHarnessOptions {
  readySelector?: string;
  windowKey?: string;
}

const DEFAULT_READY_SELECTOR = '[data-testid="rstest-ready"]';
const DEFAULT_WINDOW_KEY = '__meteorRstest';

function getWindowKey(options: MeteorPageHarnessOptions = {}) {
  return options.windowKey ?? DEFAULT_WINDOW_KEY;
}

async function evaluateHarness<T>(
  page: Page,
  expression: (args: { payload: any; windowKey: string }) => T | Promise<T>,
  payload: any,
  options: MeteorPageHarnessOptions = {},
) {
  return await page.evaluate(expression, {
    payload,
    windowKey: getWindowKey(options),
  });
}

export async function bootMeteorPageHarness(
  page: Page,
  rootUrl: string,
  options: MeteorPageHarnessOptions = {},
) {
  await page.goto(rootUrl, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector(options.readySelector ?? DEFAULT_READY_SELECTOR);
  await page.waitForFunction((windowKey) => Boolean((window as any)[windowKey]), getWindowKey(options));
}

export async function callMeteorMethod(
  page: Page,
  methodName: string,
  args: any[] = [],
  options: MeteorPageHarnessOptions = {},
) {
  return await evaluateHarness(
    page,
    async ({ payload, windowKey }) => await (window as any)[windowKey].call(payload.methodName, ...payload.args),
    { args, methodName },
    options,
  );
}

export async function getMeteorCurrentUser(
  page: Page,
  options: MeteorPageHarnessOptions = {},
) {
  return await evaluateHarness(
    page,
    ({ windowKey }) => (window as any)[windowKey].currentUser(),
    null,
    options,
  );
}

export async function loginMeteorUser(
  page: Page,
  username: string,
  password: string,
  options: MeteorPageHarnessOptions = {},
) {
  return await evaluateHarness(
    page,
    async ({ payload, windowKey }) => await (window as any)[windowKey].login(payload.username, payload.password),
    { password, username },
    options,
  );
}

export async function logoutMeteorUser(
  page: Page,
  options: MeteorPageHarnessOptions = {},
) {
  return await evaluateHarness(
    page,
    async ({ windowKey }) => await (window as any)[windowKey].logout(),
    null,
    options,
  );
}

export async function subscribeMeteor(
  page: Page,
  name: string,
  args: any[] = [],
  options: MeteorPageHarnessOptions = {},
) {
  return await evaluateHarness(
    page,
    async ({ payload, windowKey }) => await (window as any)[windowKey].subscribe(payload.name, ...payload.args),
    { args, name },
    options,
  );
}

export async function stopMeteorSubscription(
  page: Page,
  subscriptionId: string,
  options: MeteorPageHarnessOptions = {},
) {
  return await evaluateHarness(
    page,
    async ({ payload, windowKey }) => await (window as any)[windowKey].stop(payload.subscriptionId),
    { subscriptionId },
    options,
  );
}

export async function findMeteorDocs(
  page: Page,
  collectionName: string,
  selector = {},
  queryOptions = {},
  options: MeteorPageHarnessOptions = {},
) {
  return await evaluateHarness(
    page,
    ({ payload, windowKey }) =>
      (window as any)[windowKey].find(payload.collectionName, payload.selector, payload.queryOptions),
    { collectionName, queryOptions, selector },
    options,
  );
}

export async function findOneMeteorDoc(
  page: Page,
  collectionName: string,
  selector = {},
  queryOptions = {},
  options: MeteorPageHarnessOptions = {},
) {
  return await evaluateHarness(
    page,
    ({ payload, windowKey }) =>
      (window as any)[windowKey].findOne(payload.collectionName, payload.selector, payload.queryOptions),
    { collectionName, queryOptions, selector },
    options,
  );
}

export async function waitForMeteorCount(
  page: Page,
  collectionName: string,
  selector: any,
  expectedCount: number,
  timeoutMs = 5000,
  options: MeteorPageHarnessOptions = {},
) {
  return await evaluateHarness(
    page,
    async ({ payload, windowKey }) =>
      await (window as any)[windowKey].waitForCount(
        payload.collectionName,
        payload.selector,
        payload.expectedCount,
        payload.timeoutMs,
      ),
    { collectionName, expectedCount, selector, timeoutMs },
    options,
  );
}

export async function waitForMeteorField(
  page: Page,
  collectionName: string,
  selector: any,
  fieldPath: string,
  expectedValue: any,
  timeoutMs = 5000,
  options: MeteorPageHarnessOptions = {},
) {
  return await evaluateHarness(
    page,
    async ({ payload, windowKey }) =>
      await (window as any)[windowKey].waitForField(
        payload.collectionName,
        payload.selector,
        payload.fieldPath,
        payload.expectedValue,
        payload.timeoutMs,
      ),
    { collectionName, expectedValue, fieldPath, selector, timeoutMs },
    options,
  );
}

export async function getMeteorSubscriptionState(
  page: Page,
  subscriptionId: string,
  options: MeteorPageHarnessOptions = {},
) {
  return await evaluateHarness(
    page,
    ({ payload, windowKey }) => (window as any)[windowKey].getSubscriptionState(payload.subscriptionId),
    { subscriptionId },
    options,
  );
}

export async function waitForMeteorSubscriptionStop(
  page: Page,
  subscriptionId: string,
  timeoutMs = 5000,
  options: MeteorPageHarnessOptions = {},
) {
  return await evaluateHarness(
    page,
    async ({ payload, windowKey }) =>
      await (window as any)[windowKey].waitForSubscriptionStop(payload.subscriptionId, payload.timeoutMs),
    { subscriptionId, timeoutMs },
    options,
  );
}

export const bootHarness = bootMeteorPageHarness;
export const currentUser = getMeteorCurrentUser;
export const find = findMeteorDocs;
export const findOne = findOneMeteorDoc;
export const logout = logoutMeteorUser;
export const stop = stopMeteorSubscription;
export const subscriptionState = getMeteorSubscriptionState;
export const waitForCount = waitForMeteorCount;
export const waitForField = waitForMeteorField;
export const waitForSubscriptionStop = waitForMeteorSubscriptionStop;

export async function call(
  page: Page,
  methodName: string,
  ...args: any[]
) {
  return await callMeteorMethod(page, methodName, args);
}

export async function login(
  page: Page,
  username: string,
  password: string,
  options: MeteorPageHarnessOptions = {},
) {
  return await loginMeteorUser(page, username, password, options);
}

export async function subscribe(
  page: Page,
  name: string,
  ...args: any[]
) {
  return await subscribeMeteor(page, name, args);
}
