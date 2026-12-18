(function(global, factory) {
  typeof exports === "object" && typeof module !== "undefined" ? factory(exports) : typeof define === "function" && define.amd ? define(["exports"], factory) : (global = typeof globalThis !== "undefined" ? globalThis : global || self, factory(global.OSGeolocationWrapper = {}));
})(this, function(exports2) {
  "use strict";var __typeError = (msg) => {
  throw TypeError(msg);
};
var __accessCheck = (obj, member, msg) => member.has(obj) || __typeError("Cannot " + msg);
var __privateGet = (obj, member, getter) => (__accessCheck(obj, member, "read from private field"), getter ? getter.call(obj) : member.get(obj));
var __privateAdd = (obj, member, value) => member.has(obj) ? __typeError("Cannot add the same private member more than once") : member instanceof WeakSet ? member.add(obj) : member.set(obj, value);
var __privateSet = (obj, member, value, setter) => (__accessCheck(obj, member, "write to private field"), setter ? setter.call(obj, value) : member.set(obj, value), value);
var __privateMethod = (obj, member, method) => (__accessCheck(obj, member, "access private method"), method);

  var _lastPosition, _timers, _callbackIdsMap, _latestOrientation, _OSGeolocation_instances, updateOrientation_fn, augmentPosition_fn, createTimeout_fn, convertFromLegacy_fn, isLegacyPosition_fn, shouldUseWebApi_fn, isCapacitorPluginDefined_fn, isCordovaPluginDefined_fn, hasNativeTimeoutHandling_fn;
  const byteToHex = [];
  for (let i = 0; i < 256; ++i) {
    byteToHex.push((i + 256).toString(16).slice(1));
  }
  function unsafeStringify(arr, offset = 0) {
    return (byteToHex[arr[offset + 0]] + byteToHex[arr[offset + 1]] + byteToHex[arr[offset + 2]] + byteToHex[arr[offset + 3]] + "-" + byteToHex[arr[offset + 4]] + byteToHex[arr[offset + 5]] + "-" + byteToHex[arr[offset + 6]] + byteToHex[arr[offset + 7]] + "-" + byteToHex[arr[offset + 8]] + byteToHex[arr[offset + 9]] + "-" + byteToHex[arr[offset + 10]] + byteToHex[arr[offset + 11]] + byteToHex[arr[offset + 12]] + byteToHex[arr[offset + 13]] + byteToHex[arr[offset + 14]] + byteToHex[arr[offset + 15]]).toLowerCase();
  }
  let getRandomValues;
  const rnds8 = new Uint8Array(16);
  function rng() {
    if (!getRandomValues) {
      if (typeof crypto === "undefined" || !crypto.getRandomValues) {
        throw new Error("crypto.getRandomValues() not supported. See https://github.com/uuidjs/uuid#getrandomvalues-not-supported");
      }
      getRandomValues = crypto.getRandomValues.bind(crypto);
    }
    return getRandomValues(rnds8);
  }
  const randomUUID = typeof crypto !== "undefined" && crypto.randomUUID && crypto.randomUUID.bind(crypto);
  const native = { randomUUID };
  function v4(options, buf, offset) {
    if (native.randomUUID && true && !options) {
      return native.randomUUID();
    }
    options = options || {};
    const rnds = options.random ?? options.rng?.() ?? rng();
    if (rnds.length < 16) {
      throw new Error("Random bytes length must be >= 16");
    }
    rnds[6] = rnds[6] & 15 | 64;
    rnds[8] = rnds[8] & 63 | 128;
    return unsafeStringify(rnds);
  }
  class OSGeolocation {
    constructor() {
      __privateAdd(this, _OSGeolocation_instances);
      __privateAdd(this, _lastPosition, null);
      __privateAdd(this, _timers, {});
      __privateAdd(this, _callbackIdsMap, {});
      __privateAdd(this, _latestOrientation, null);
      if (typeof window !== "undefined") {
        const win = window;
        if ("ondeviceorientationabsolute" in win) {
          win.addEventListener("deviceorientationabsolute", (event) => __privateMethod(this, _OSGeolocation_instances, updateOrientation_fn).call(this, event, true), true);
        } else if ("ondeviceorientation" in win) {
          win.addEventListener("deviceorientation", (event) => __privateMethod(this, _OSGeolocation_instances, updateOrientation_fn).call(this, event, false), true);
        }
      }
    }
    getCurrentPosition(success, error, options) {
      if (__privateMethod(this, _OSGeolocation_instances, shouldUseWebApi_fn).call(this)) {
        navigator.geolocation.getCurrentPosition(
          (pos) => success(__privateMethod(this, _OSGeolocation_instances, augmentPosition_fn).call(this, pos, false)),
          error,
          options
        );
        return;
      }
      let id = v4();
      let timeoutID;
      let hasNative = false;
      const successCallback = (position) => {
        if (!hasNative && typeof __privateGet(this, _timers)[id] == "undefined") {
          return;
        }
        if (__privateMethod(this, _OSGeolocation_instances, isLegacyPosition_fn).call(this, position)) {
          position = __privateMethod(this, _OSGeolocation_instances, convertFromLegacy_fn).call(this, position);
        }
        clearTimeout(timeoutID);
        __privateSet(this, _lastPosition, position);
        success(position);
      };
      const errorCallback = (e) => {
        if (typeof __privateGet(this, _timers)[id] !== "undefined") {
          clearTimeout(__privateGet(this, _timers)[id]);
        }
        error(e);
      };
      if (__privateGet(this, _lastPosition) && options.maximumAge && (/* @__PURE__ */ new Date()).getTime() - __privateGet(this, _lastPosition).timestamp <= options.maximumAge) {
        success(__privateGet(this, _lastPosition));
      } else if (options.timeout === 0) {
        error({
          code: "OS-PLUG-GLOC-0017",
          message: "The Timeout value in CurrentPositionOptions is set to 0 and: (1) no cached Position object available, or (2) cached Position object's age exceeds provided CurrentPositionOptions' maximumAge parameter."
        });
      } else {
        __privateMethod(this, _OSGeolocation_instances, hasNativeTimeoutHandling_fn).call(this, (nativeTimeout) => {
          hasNative = nativeTimeout;
          if (!hasNative && options.timeout !== Infinity) {
            timeoutID = __privateMethod(this, _OSGeolocation_instances, createTimeout_fn).call(this, errorCallback, options.timeout, false, id);
            __privateGet(this, _timers)[id] = timeoutID;
          }
          if (__privateMethod(this, _OSGeolocation_instances, isCapacitorPluginDefined_fn).call(this)) {
            window.CapacitorPlugins.Geolocation.getCurrentPosition(options).then(successCallback).catch(errorCallback);
          } else {
            cordova.plugins.Geolocation.getCurrentPosition(options, successCallback, errorCallback);
          }
        });
      }
    }
    watchPosition(success, error, options) {
      if (__privateMethod(this, _OSGeolocation_instances, shouldUseWebApi_fn).call(this)) {
        return navigator.geolocation.watchPosition(
          (pos) => success(__privateMethod(this, _OSGeolocation_instances, augmentPosition_fn).call(this, pos, true)),
          error,
          options
        );
      }
      let watchId = v4();
      let timeoutID;
      let hasNative = false;
      const successCallback = (res) => {
        if (!hasNative && typeof __privateGet(this, _timers)[watchId] == "undefined") {
          return;
        }
        if (__privateMethod(this, _OSGeolocation_instances, isLegacyPosition_fn).call(this, res)) {
          res = __privateMethod(this, _OSGeolocation_instances, convertFromLegacy_fn).call(this, res);
        }
        clearTimeout(__privateGet(this, _timers)[watchId]);
        __privateSet(this, _lastPosition, res);
        success(res);
      };
      const errorCallback = (e) => {
        if (typeof timeoutID !== "undefined") {
          clearTimeout(timeoutID);
        }
        error(e);
      };
      const watchAddedCallback = (callbackId) => {
        __privateGet(this, _callbackIdsMap)[watchId] = callbackId;
      };
      __privateMethod(this, _OSGeolocation_instances, hasNativeTimeoutHandling_fn).call(this, (nativeTimeout) => {
        hasNative = nativeTimeout;
        if (!hasNative && options.timeout !== Infinity) {
          timeoutID = __privateMethod(this, _OSGeolocation_instances, createTimeout_fn).call(this, errorCallback, options.timeout, true, watchId);
          __privateGet(this, _timers)[watchId] = timeoutID;
        }
        options.id = watchId;
        if (__privateMethod(this, _OSGeolocation_instances, isCapacitorPluginDefined_fn).call(this)) {
          window.CapacitorPlugins.Geolocation.watchPosition(options, (position, err) => {
            if (err) {
              errorCallback(err);
            } else if (position) {
              successCallback(position);
            }
          }).then(watchAddedCallback);
        } else {
          cordova.plugins.Geolocation.watchPosition(options, successCallback, errorCallback);
        }
      });
      return watchId;
    }
    /**
     * Tells whether the Location Button shows a button: AVAILABLE_SYSTEM on Android 17 and later,
     * AVAILABLE_COMPAT on older Android versions, and UNAVAILABLE on iOS, in a PWA, or when the
     * native code doesn't support the button.
     */
    getLocationButtonState(success) {
      const resolve = (result) => {
        if (result?.state === "system") success("AVAILABLE_SYSTEM");
        else if (result?.state === "compat") success("AVAILABLE_COMPAT");
        else success("UNAVAILABLE");
      };
      let plugin;
      if (__privateMethod(this, _OSGeolocation_instances, isCapacitorPluginDefined_fn).call(this)) {
        plugin = window.CapacitorPlugins.Geolocation;
      } else if (__privateMethod(this, _OSGeolocation_instances, isCordovaPluginDefined_fn).call(this)) {
        plugin = cordova.plugins.Geolocation;
      }
      if (typeof plugin?.getLocationButtonState !== "function") {
        resolve();
        return;
      }
      plugin.getLocationButtonState().then(resolve, () => resolve());
    }
    /**
    * Clears the specified heading watch.
    */
    clearWatch(options, success = () => {
    }, error = () => {
    }) {
      if (__privateMethod(this, _OSGeolocation_instances, shouldUseWebApi_fn).call(this)) {
        navigator.geolocation.clearWatch(options.id);
        success();
        return;
      }
      clearTimeout(__privateGet(this, _timers)[options.id]);
      delete __privateGet(this, _timers)[options.id];
      let optionsWithCorrectId = options;
      if (__privateGet(this, _callbackIdsMap)[options.id]) {
        optionsWithCorrectId = { id: __privateGet(this, _callbackIdsMap)[options.id] };
      }
      const successCallback = () => {
        delete __privateGet(this, _callbackIdsMap)[options.id];
        success();
      };
      if (__privateMethod(this, _OSGeolocation_instances, isCapacitorPluginDefined_fn).call(this)) {
        window.CapacitorPlugins.Geolocation.clearWatch(optionsWithCorrectId).then(successCallback).catch(error);
      } else {
        cordova.plugins.Geolocation.clearWatch(optionsWithCorrectId, successCallback, error);
      }
    }
  }
  _lastPosition = new WeakMap();
  _timers = new WeakMap();
  _callbackIdsMap = new WeakMap();
  _latestOrientation = new WeakMap();
  _OSGeolocation_instances = new WeakSet();
  updateOrientation_fn = function(event, isAbsolute) {
    let trueHeading = null;
    let magneticHeading = null;
    let headingAccuracy = null;
    if (isAbsolute && event.alpha !== null) {
      trueHeading = (360 - event.alpha) % 360;
    } else if (event.webkitCompassHeading !== void 0 && event.webkitCompassHeading !== null) {
      magneticHeading = event.webkitCompassHeading;
      headingAccuracy = event.webkitCompassAccuracy;
    } else if (event.alpha !== null && event.absolute === true) {
      trueHeading = (360 - event.alpha) % 360;
    } else if (event.alpha !== null) {
      magneticHeading = (360 - event.alpha) % 360;
    }
    if (trueHeading !== null || magneticHeading !== null) {
      __privateSet(this, _latestOrientation, {
        trueHeading,
        magneticHeading,
        headingAccuracy
      });
    }
  };
  augmentPosition_fn = function(pos, isWatch = false) {
    const coords = pos.coords;
    const orientation = isWatch ? __privateGet(this, _latestOrientation) : null;
    const heading = orientation?.trueHeading ?? orientation?.magneticHeading ?? (isWatch ? coords.heading : null) ?? null;
    return {
      timestamp: pos.timestamp,
      coords: {
        latitude: coords.latitude,
        longitude: coords.longitude,
        accuracy: coords.accuracy,
        altitude: coords.altitude,
        altitudeAccuracy: coords.altitudeAccuracy,
        speed: coords.speed,
        heading,
        magneticHeading: orientation?.magneticHeading ?? null,
        trueHeading: orientation?.trueHeading ?? null,
        headingAccuracy: orientation?.headingAccuracy ?? null,
        course: (isWatch ? coords.heading : null) ?? null
      }
    };
  };
  /**
   * Returns a timeout failure, closed over a specified timeout value and error callback.
   * @param onError the error callback
   * @param timeout timeout in ms
   * @param isWatch returns `true` if the caller of this function was the from the watch flow
   * @param id the watch ID
   * @returns the timeout's ID
   */
  createTimeout_fn = function(onError, timeout, isWatch, id) {
    let t = setTimeout(() => {
      if (isWatch === true) {
        this.clearWatch({ id });
      }
      onError({
        code: "OS-PLUG-GLOC-0010",
        message: "Could not obtain location in time. Try with a higher timeout."
      });
    }, timeout);
    return t;
  };
  /**
   * 
   * @param lPosition the position in its' legacy 
   * @returns new Position instance
   */
  convertFromLegacy_fn = function(lPosition) {
    return {
      coords: {
        latitude: lPosition.latitude,
        longitude: lPosition.longitude,
        altitude: lPosition.altitude,
        accuracy: lPosition.accuracy,
        heading: lPosition.heading,
        speed: lPosition.velocity,
        altitudeAccuracy: lPosition.altitudeAccuracy,
        magneticHeading: lPosition.magneticHeading,
        trueHeading: lPosition.trueHeading,
        headingAccuracy: lPosition.headingAccuracy,
        course: lPosition.course
      },
      timestamp: lPosition.timestamp
    };
  };
  /**
   * In previous versions of the plugin, the native side would return speed as `velocity`
   * From now on, it returns the same value under `speed`
   * @param position the position to verify
   * @returns true if the object contains the `velocity` property
   */
  isLegacyPosition_fn = function(position) {
    return position.velocity !== void 0;
  };
  /**
   * @returns true if should use web API, false otherwise
   */
  shouldUseWebApi_fn = function() {
    return !(__privateMethod(this, _OSGeolocation_instances, isCapacitorPluginDefined_fn).call(this) || __privateMethod(this, _OSGeolocation_instances, isCordovaPluginDefined_fn).call(this));
  };
  /**
   * Checks if @capacitor/geolocation plugin is defined
   * 
   * @returns true if geolocation capacitor plugin is available; false otherwise
   */
  isCapacitorPluginDefined_fn = function() {
    return typeof window !== "undefined" && typeof window.CapacitorPlugins !== "undefined" && typeof window.CapacitorPlugins.Geolocation !== "undefined";
  };
  /**
   * Checks if Cordova Geolocation plugin is defined
   * 
   * @returns true if geolocation cordova plugin is available; false otherwise
   */
  isCordovaPluginDefined_fn = function() {
    return typeof cordova !== "undefined" && typeof cordova.plugins !== "undefined" && typeof cordova.plugins.Geolocation !== "undefined";
  };
  /**
   * Checks whether the native Geolocation plugin supports built-in timeout handling.
   * Calls the success callback with `true` if supported, otherwise `false`.
   * 
   * @param success Callback receiving a boolean indicating if native timeout handling is available.
   */
  hasNativeTimeoutHandling_fn = function(success) {
    if (__privateMethod(this, _OSGeolocation_instances, isCapacitorPluginDefined_fn).call(this)) {
      success(true);
      return;
    }
    if (typeof cordova !== "undefined" && cordova.plugins && cordova.plugins.Geolocation && typeof cordova.plugins.Geolocation.hasNativeTimeoutHandling === "function") {
      cordova.plugins.Geolocation.hasNativeTimeoutHandling(success, () => success(false));
    } else {
      success(false);
    }
  };
  const OSGeolocationInstance = new OSGeolocation();
  const locationButtonMounts = /* @__PURE__ */ new Map();
  const locationButtonHandlesByContainerId = /* @__PURE__ */ new Map();
  function locationButtonHandles(containerId) {
    return locationButtonHandlesByContainerId.get(containerId) ?? [];
  }
  function findLocationButtonContainer(containerId) {
    const taken = new Set(locationButtonHandles(containerId).map((handle) => locationButtonMounts.get(handle)?.container));
    const containers = Array.from(document.querySelectorAll(`[id="${CSS.escape(containerId)}"]`));
    return containers.find((container) => !taken.has(container)) ?? containers[0] ?? null;
  }
  const defaultBackgroundColor = "var(--token-bg-primary-base-default, var(--background-color-primary, var(--token-semantics-primary-base, var(--color-primary, #105CEF))))";
  function resolveBackgroundColor(value) {
    const color = typeof value === "string" ? value.trim() : "";
    return color !== "" && CSS.supports("color", color) ? color : defaultBackgroundColor;
  }
  const locationButtonStyles = [
    ["backgroundColor", "background-color", ""],
    ["textColor", "color", ""],
    ["iconColor", "--os-location-button-icon-color", ""],
    ["borderColor", "border-color", ""],
    ["cornerRadius", "border-radius", "px"],
    ["borderWidth", "border-width", "px"]
  ];
  const locationButtonAttributes = [
    ["textType", "text-type", (value) => String(value)],
    ["maximumAge", "maximum-age", (value) => String(value)],
    ["timeout", "timeout", (value) => String(value)],
    ["enableLocationFallback", "enable-location-fallback", (value) => value ? "true" : "false"]
  ];
  function applyLocationButtonProperties(element, properties) {
    for (const [property, attribute, format] of locationButtonAttributes) {
      if (!Object.prototype.hasOwnProperty.call(properties, property)) continue;
      const value = properties[property];
      if (value === void 0 || value === null || value === "") {
        element.removeAttribute(attribute);
      } else {
        element.setAttribute(attribute, format(value));
      }
    }
    for (const [property, cssProperty, unit] of locationButtonStyles) {
      if (!Object.prototype.hasOwnProperty.call(properties, property)) continue;
      if (property === "backgroundColor") {
        element.style.setProperty(cssProperty, resolveBackgroundColor(properties[property]));
        continue;
      }
      const value = properties[property];
      if (value === void 0 || value === null || value === "") {
        element.style.removeProperty(cssProperty);
      } else {
        element.style.setProperty(cssProperty, `${String(value)}${unit}`);
      }
    }
  }
  function hideUndefinedLocationButtons() {
    if (document.querySelector("style[data-os-location-button-undefined]")) return;
    const style = document.createElement("style");
    style.dataset.osLocationButtonUndefined = "";
    style.textContent = "os-location-button:not(:defined) { display: none !important; }";
    document.head.append(style);
  }
  function mountLocationButton(containerId, properties, onGrant, onPosition, onError) {
    if (typeof document === "undefined" || typeof customElements === "undefined") {
      throw new Error("Location Button requires a browser document");
    }
    hideUndefinedLocationButtons();
    const container = findLocationButtonContainer(containerId);
    if (!container) {
      throw new Error(`Location Button container not found: ${containerId}`);
    }
    for (const existingHandle of locationButtonHandles(containerId)) {
      if (locationButtonMounts.get(existingHandle)?.container === container) destroyLocationButton(existingHandle);
    }
    const element = document.createElement("os-location-button");
    applyLocationButtonProperties(element, properties);
    const grantListener = (event) => {
      const detail = event.detail;
      if (typeof detail?.granted === "boolean") onGrant?.(detail.granted);
    };
    const isNestedPosition = (value) => "coords" in value && value.coords != null;
    const positionListener = (event) => {
      const detail = event.detail;
      if (!detail) return;
      const position = isNestedPosition(detail) ? detail : {
        timestamp: detail.timestamp,
        coords: {
          latitude: detail.latitude,
          longitude: detail.longitude,
          accuracy: detail.accuracy,
          altitude: detail.altitude,
          altitudeAccuracy: detail.altitudeAccuracy,
          heading: detail.heading,
          speed: detail.speed
        }
      };
      if (Number.isFinite(position.coords.latitude) && Number.isFinite(position.coords.longitude) && Number.isFinite(position.coords.accuracy) && Number.isFinite(position.timestamp)) {
        onPosition?.(position);
      }
    };
    const errorListener = (event) => {
      const detail = event.detail;
      onError?.(
        typeof detail?.reason === "string" ? detail.reason : "Location Button failed",
        typeof detail?.code === "string" ? detail.code : void 0
      );
    };
    element.addEventListener("location-grant", grantListener);
    element.addEventListener("location-position", positionListener);
    element.addEventListener("location-error", errorListener);
    container.replaceChildren(element);
    const handle = v4();
    locationButtonHandlesByContainerId.set(containerId, [...locationButtonHandles(containerId), handle]);
    locationButtonMounts.set(handle, {
      containerId,
      container,
      element,
      dispose: () => {
        element.removeEventListener("location-grant", grantListener);
        element.removeEventListener("location-position", positionListener);
        element.removeEventListener("location-error", errorListener);
        element.remove();
      }
    });
    return handle;
  }
  function updateLocationButton(handle, properties) {
    const mount = locationButtonMounts.get(handle);
    if (!mount) throw new Error("Location Button handle is not mounted");
    if (!mount.container.isConnected) {
      const container = findLocationButtonContainer(mount.containerId);
      if (!container) {
        throw new Error(`Location Button container not found: ${mount.containerId}`);
      }
      mount.container = container;
    }
    if (mount.element.parentElement !== mount.container) mount.container.replaceChildren(mount.element);
    applyLocationButtonProperties(mount.element, properties);
  }
  function updateLocationButtonInContainer(containerId, properties) {
    const handles = locationButtonHandles(containerId);
    const handle = handles[handles.length - 1];
    if (handle) updateLocationButton(handle, properties);
  }
  function destroyLocationButton(handle) {
    const mount = locationButtonMounts.get(handle);
    if (!mount) return;
    locationButtonMounts.delete(handle);
    const handles = locationButtonHandles(mount.containerId).filter((other) => other !== handle);
    if (handles.length > 0) locationButtonHandlesByContainerId.set(mount.containerId, handles);
    else locationButtonHandlesByContainerId.delete(mount.containerId);
    mount.dispose();
  }
  function destroyLocationButtonInContainer(containerId) {
    const handle = locationButtonHandles(containerId)[0];
    if (handle) destroyLocationButton(handle);
  }
  exports2.OSGeolocationInstance = OSGeolocationInstance;
  exports2.destroyLocationButton = destroyLocationButton;
  exports2.destroyLocationButtonInContainer = destroyLocationButtonInContainer;
  exports2.mountLocationButton = mountLocationButton;
  exports2.updateLocationButton = updateLocationButton;
  exports2.updateLocationButtonInContainer = updateLocationButtonInContainer;
  Object.defineProperty(exports2, Symbol.toStringTag, { value: "Module" });
});
