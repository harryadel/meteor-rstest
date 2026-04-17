import { EJSON } from 'meteor/ejson';
import { Meteor } from 'meteor/meteor';

import ensureHtmlShell from './htmlShell';

function serializeError(error) {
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

function getValueByPath(target, path) {
  return path.split('.').reduce((value, key) => value?.[key], target);
}

async function waitFor(check, timeoutMs = 5000, intervalMs = 50) {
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

function getCollection(name) {
  return Meteor.connection?._mongo_livedata_collections?.[name] || null;
}

function syncReadyMarker(readyHtml) {
  const markerId = 'meteor-rstest-ready-marker';
  const existing = document.getElementById(markerId);
  const wrapper = existing || document.createElement('div');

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

function ensureReadyMarker(readyHtml) {
  syncReadyMarker(readyHtml);

  if (window.__meteorRstestReadyMarkerObserver) {
    return;
  }

  const observer = new MutationObserver(() => {
    syncReadyMarker(readyHtml);
  });

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
  });

  window.__meteorRstestReadyMarkerObserver = observer;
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

function installBrowserHarness() {
  if (window.__meteorRstest?.call) {
    return window.__meteorRstest;
  }

  const subscriptions = new Map();
  let nextSubscriptionId = 1;

  ensureReadyMarker('<main data-testid="rstest-ready">meteor-rstest-ready</main>');

  const harness = {
    async call(methodName, ...args) {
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

    find(collectionName, selector = {}, options = {}) {
      const collection = getCollection(collectionName);
      if (!collection) {
        return [];
      }

      return collection.find(selector, options).fetch();
    },

    findOne(collectionName, selector = {}, options = {}) {
      const collection = getCollection(collectionName);
      if (!collection) {
        return null;
      }

      return collection.findOne(selector, options);
    },

    getSubscriptionState(subscriptionId) {
      const entry = subscriptions.get(subscriptionId);
      if (!entry) {
        return null;
      }

      return EJSON.clone(entry.state);
    },

    async login(username, password) {
      if (typeof Meteor.loginWithPassword !== 'function') {
        throw new Error('Meteor Accounts is not available in this app.');
      }

      return await new Promise((resolve, reject) => {
        Meteor.loginWithPassword(username, password, (error) => {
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
        Meteor.logout((error) => {
          if (error) {
            reject(serializeError(error));
            return;
          }

          resolve(true);
        });
      });
    },

    async stop(subscriptionId) {
      const entry = subscriptions.get(subscriptionId);
      if (!entry) {
        return false;
      }

      entry.handle.stop();
      subscriptions.delete(subscriptionId);
      await new Promise((resolve) => Meteor.setTimeout(resolve, 25));
      return true;
    },

    async subscribe(name, ...args) {
      return await new Promise((resolve, reject) => {
        const subscriptionId = `sub-${nextSubscriptionId++}`;
        const state = {
          error: null,
          ready: false,
          stopped: false,
        };

        const callbacks = {
          onReady() {
            state.ready = true;
            resolve(subscriptionId);
          },
          onStop(error) {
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

    async waitForCount(collectionName, selector = {}, expectedCount, timeoutMs = 5000) {
      return await waitFor(() => {
        const docs = harness.find(collectionName, selector);
        return docs.length === expectedCount ? { count: docs.length } : false;
      }, timeoutMs);
    },

    async waitForField(collectionName, selector = {}, fieldPath, expectedValue, timeoutMs = 5000) {
      return await waitFor(() => {
        const doc = harness.findOne(collectionName, selector);
        if (!doc) {
          return false;
        }

        const value = getValueByPath(doc, fieldPath);
        return EJSON.equals(value, expectedValue) ? { value } : false;
      }, timeoutMs);
    },

    async waitForSubscriptionStop(subscriptionId, timeoutMs = 5000) {
      return await waitFor(() => {
        const state = harness.getSubscriptionState(subscriptionId);
        return state?.stopped ? state : false;
      }, timeoutMs);
    },
  };

  window.__meteorRstest = harness;
  return harness;
}

async function runTests() {
  const detail = Meteor.settings?.public?.rstestRuntimeArgs || {};
  const bootstrapModule = detail?.manifest?.bootstrap?.clientModule;

  if (bootstrapModule) {
    const runtimeRequire = globalThis.require || Package?.modules?.require;

    if (typeof runtimeRequire !== 'function') {
      console.error(`meteor-rstest could not require bootstrap module "${bootstrapModule}"`);
    } else {
      try {
        runtimeRequire(bootstrapModule);
      } catch (error) {
        console.error(`meteor-rstest failed to require bootstrap module "${bootstrapModule}"`, error);
      }
    }
  }

  installBrowserHarness();

  const shell = ensureHtmlShell();
  shell.dataset.manifest = JSON.stringify(detail);

  window.dispatchEvent(
    new CustomEvent('meteor-rstest-ready', {
      detail,
    }),
  );
}

Meteor.startup(() => {
  runTests().catch((error) => {
    console.error(error);
  });
});

export { runTests };
