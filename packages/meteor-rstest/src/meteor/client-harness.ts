import { EJSON } from 'meteor/ejson';
import { Meteor } from 'meteor/meteor';

type HarnessWindow = Window & Record<string, any>;

export interface InstallMeteorRstestClientHarnessOptions {
  dispatchReadyEvent?: boolean;
  readyHtml?: string;
  readyTestId?: string;
  windowKey?: string;
}

function serializeError(error: any) {
  if (!error) {
    return null;
  }

  return {
    error: error.error,
    reason: error.reason,
    message: error.message,
    details: error.details,
  };
}

function getValueByPath(target: Record<string, any> | null, path: string) {
  return path.split('.').reduce((value, key) => value?.[key], target);
}

async function waitFor(check: () => any, timeoutMs = 5000, intervalMs = 50) {
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    const result = check();
    if (result) {
      return result;
    }

    await new Promise((resolve) => Meteor.setTimeout(resolve, intervalMs));
  }

  throw new Error('Timed out waiting for condition.');
}

function getCollection(name: string) {
  return Meteor.connection?._mongo_livedata_collections?.[name] || null;
}

function buildReadyHtml(readyTestId: string) {
  return `<main data-testid="${readyTestId}">meteor-rstest-ready</main>`;
}

function syncReadyMarker(readyHtml: string) {
  const markerId = 'meteor-rstest-ready-marker';
  const existing = document.getElementById(markerId);
  const wrapper = existing ?? document.createElement('div');

  wrapper.id = markerId;
  wrapper.dataset.rstestMarker = 'true';
  if (wrapper.innerHTML !== readyHtml) {
    wrapper.innerHTML = readyHtml;
  }

  if (document.body) {
    if (wrapper.parentElement !== document.body) {
      document.body.appendChild(wrapper);
    }

    return;
  }

  document.addEventListener(
    'DOMContentLoaded',
    () => {
      document.body.appendChild(wrapper);
    },
    { once: true },
  );
}

function ensureReadyMarker(readyHtml: string) {
  syncReadyMarker(readyHtml);

  const harnessWindow = window as HarnessWindow;
  if (harnessWindow.__meteorRstestReadyMarkerObserver) {
    return;
  }

  const observer = new MutationObserver(() => {
    syncReadyMarker(readyHtml);
  });

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
  });

  harnessWindow.__meteorRstestReadyMarkerObserver = observer;
}

function getCurrentUserDocument() {
  return typeof Meteor.user === 'function' ? Meteor.user() : null;
}

function getCurrentUserId() {
  if (typeof Meteor.userId === 'function') {
    return Meteor.userId();
  }

  return Meteor.connection?._userId ?? null;
}

export function installMeteorRstestClientHarness(
  options: InstallMeteorRstestClientHarnessOptions = {},
) {
  const dispatchReadyEvent = options.dispatchReadyEvent !== false;
  const readyTestId = options.readyTestId ?? 'rstest-ready';
  const windowKey = options.windowKey ?? '__meteorRstest';
  const subscriptions = new Map<string, any>();
  let nextSubscriptionId = 1;

  ensureReadyMarker(options.readyHtml ?? buildReadyHtml(readyTestId));

  const harness = {
    async call(methodName: string, ...args: any[]) {
      try {
        return await Meteor.callAsync(methodName, ...args);
      } catch (error) {
        throw new Error(JSON.stringify(serializeError(error)));
      }
    },

    currentUser() {
      const user = getCurrentUserDocument();

      return {
        userId: getCurrentUserId(),
        group: user?.group || null,
        username: user?.username || null,
      };
    },

    find(collectionName: string, selector = {}, options = {}) {
      const collection = getCollection(collectionName);
      if (!collection) {
        return [];
      }

      return collection.find(selector, options).fetch();
    },

    findOne(collectionName: string, selector = {}, options = {}) {
      const collection = getCollection(collectionName);
      if (!collection) {
        return null;
      }

      return collection.findOne(selector, options);
    },

    getSubscriptionState(subscriptionId: string) {
      const entry = subscriptions.get(subscriptionId);
      if (!entry) {
        return null;
      }

      return EJSON.clone(entry.state);
    },

    async login(username: string, password: string) {
      if (typeof Meteor.loginWithPassword !== 'function') {
        throw new Error('Meteor Accounts is not available in this app.');
      }

      return await new Promise((resolve, reject) => {
        Meteor.loginWithPassword(username, password, (error: any) => {
          if (error) {
            reject(serializeError(error));
            return;
          }

          Meteor.setTimeout(() => {
            const user = getCurrentUserDocument();
            resolve({
              userId: getCurrentUserId(),
              group: user?.group || null,
            });
          }, 250);
        });
      });
    },

    async logout() {
      if (typeof Meteor.logout !== 'function') {
        throw new Error('Meteor Accounts is not available in this app.');
      }

      return await new Promise((resolve, reject) => {
        Meteor.logout((error: any) => {
          if (error) {
            reject(serializeError(error));
            return;
          }

          resolve(true);
        });
      });
    },

    async stop(subscriptionId: string) {
      const entry = subscriptions.get(subscriptionId);
      if (!entry) {
        return false;
      }

      entry.handle.stop();
      subscriptions.delete(subscriptionId);
      await new Promise((resolve) => Meteor.setTimeout(resolve, 25));
      return true;
    },

    async subscribe(name: string, ...args: any[]) {
      return await new Promise((resolve, reject) => {
        const subscriptionId = `sub-${nextSubscriptionId++}`;
        const state: {
          error: ReturnType<typeof serializeError> | null;
          ready: boolean;
          stopped: boolean;
        } = {
          error: null,
          ready: false,
          stopped: false,
        };

        const callbacks = {
          onReady() {
            state.ready = true;
            resolve(subscriptionId);
          },
          onStop(error: any) {
            state.stopped = true;
            state.error = serializeError(error);

            if (!state.ready && error) {
              reject(state.error);
            }
          },
        };

        const handle = Meteor.subscribe(name, ...args, callbacks);
        subscriptions.set(subscriptionId, { args, handle, name, state });
      });
    },

    version() {
      return Meteor.release;
    },

    async waitForCount(collectionName: string, selector = {}, expectedCount: number, timeoutMs = 5000) {
      return await waitFor(() => {
        const docs = harness.find(collectionName, selector);
        return docs.length === expectedCount ? { count: docs.length } : false;
      }, timeoutMs);
    },

    async waitForField(
      collectionName: string,
      selector = {},
      fieldPath: string,
      expectedValue: any,
      timeoutMs = 5000,
    ) {
      return await waitFor(() => {
        const doc = harness.findOne(collectionName, selector);
        if (!doc) {
          return false;
        }

        const value = getValueByPath(doc, fieldPath);
        return EJSON.equals(value, expectedValue) ? { value } : false;
      }, timeoutMs);
    },

    async waitForSubscriptionStop(subscriptionId: string, timeoutMs = 5000) {
      return await waitFor(() => {
        const state = harness.getSubscriptionState(subscriptionId);
        return state?.stopped ? state : false;
      }, timeoutMs);
    },
  };

  (window as HarnessWindow)[windowKey] = harness;

  if (dispatchReadyEvent) {
    window.dispatchEvent(new CustomEvent('meteor-rstest-ready'));
  }

  return harness;
}
