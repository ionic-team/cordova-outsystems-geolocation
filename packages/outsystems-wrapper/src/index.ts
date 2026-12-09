import { ClearWatchOptions, LocationButtonState, OSGLOCPosition, PluginError, Position, CurrentPositionOptions, WatchPositionOptions } from "../../cordova-plugin/src/definitions"
import { v4 as uuidv4 } from 'uuid'

class OSGeolocation {
    #lastPosition: Position | null = null
    #timers: { [key: string]: ReturnType<typeof setTimeout> | undefined } = {}
    #callbackIdsMap: { [watchId: string]: string } = {}
    #latestOrientation: {
        magneticHeading: number | null;
        trueHeading: number | null;
        headingAccuracy: number | null;
    } | null = null;

    constructor() {
        if (typeof window !== 'undefined') {
            const win = window as any;
            if ('ondeviceorientationabsolute' in win) {
                win.addEventListener('deviceorientationabsolute', (event: any) => this.#updateOrientation(event, true), true);
            } else if ('ondeviceorientation' in win) {
                win.addEventListener('deviceorientation', (event: any) => this.#updateOrientation(event, false), true);
            }
        }
    }

    #updateOrientation(event: any, isAbsolute: boolean) {
        let trueHeading: number | null = null;
        let magneticHeading: number | null = null;
        let headingAccuracy: number | null = null;

        if (isAbsolute && event.alpha !== null) {
            trueHeading = (360 - event.alpha) % 360;
        } else if (event.webkitCompassHeading !== undefined && event.webkitCompassHeading !== null) {
            magneticHeading = event.webkitCompassHeading;
            headingAccuracy = event.webkitCompassAccuracy;
        } else if (event.alpha !== null && event.absolute === true) {
            trueHeading = (360 - event.alpha) % 360;
        } else if (event.alpha !== null) {
            magneticHeading = (360 - event.alpha) % 360;
        }

        if (trueHeading !== null || magneticHeading !== null) {
            this.#latestOrientation = {
                trueHeading,
                magneticHeading,
                headingAccuracy,
            };
        }
    }

    #augmentPosition(pos: GeolocationPosition, isWatch = false): Position {
        const coords = pos.coords;
        const orientation = isWatch ? this.#latestOrientation : null;

        const heading =
            orientation?.trueHeading ?? orientation?.magneticHeading ?? (isWatch ? coords.heading : null) ?? null;

        return {
            timestamp: pos.timestamp,
            coords: {
                latitude: coords.latitude,
                longitude: coords.longitude,
                accuracy: coords.accuracy,
                altitude: coords.altitude,
                altitudeAccuracy: (coords as any).altitudeAccuracy,
                speed: coords.speed,
                heading: heading,
                magneticHeading: orientation?.magneticHeading ?? null,
                trueHeading: orientation?.trueHeading ?? null,
                headingAccuracy: orientation?.headingAccuracy ?? null,
                course: (isWatch ? coords.heading : null) ?? null,
            },
        };
    }

    getCurrentPosition(success: (position: Position) => void, error: (err: PluginError | GeolocationPositionError) => void, options: CurrentPositionOptions): void {
        if (this.#shouldUseWebApi()) {
            // if we're not in a native mobile app, we call the good old bridge or web api 
            // (it's the same clobber)
            navigator.geolocation.getCurrentPosition(
                (pos) => success(this.#augmentPosition(pos, false)),
                error,
                options
            )
            return
        }

        let id = uuidv4()
        let timeoutID: ReturnType<typeof setTimeout> | undefined
        let hasNative = false
        const successCallback = (position: Position | OSGLOCPosition) => {

            if (!hasNative && typeof (this.#timers[id]) == 'undefined') {
                // Timeout already happened, or native fired error callback for
                // this geo request.
                // Don't continue with success callback.
                return
            }

            if (this.#isLegacyPosition(position)) {
                position = this.#convertFromLegacy(position)
            }
            clearTimeout(timeoutID)

            this.#lastPosition = position
            success(position)
        }

        const errorCallback = (e: PluginError) => {
            if (typeof (this.#timers[id]) !== 'undefined') {
                clearTimeout(this.#timers[id])
            }
            error(e)
        }

        // Check our cached position, if its timestamp difference with current time is less than the maximumAge, then just
        // fire the success callback with the cached position.
        if (this.#lastPosition && options.maximumAge && (((new Date()).getTime() - this.#lastPosition.timestamp) <= options.maximumAge)) {
            success(this.#lastPosition)
            // If the cached position check failed and the timeout was set to 0, error out with a TIMEOUT error object.
        } else if (options.timeout === 0) {
            error({
                code: "OS-PLUG-GLOC-0017",
                message: "The Timeout value in CurrentPositionOptions is set to 0 and: (1) no cached Position object available, or (2) cached Position object's age exceeds provided CurrentPositionOptions' maximumAge parameter."
            })
            // Otherwise we have to call into native to retrieve a position.
        } else {

            this.#hasNativeTimeoutHandling((nativeTimeout) => {
                hasNative = nativeTimeout;
                if (!hasNative && options.timeout !== Infinity) {
                    // If the timeout value was not set to Infinity (default), then
                    // set up a timeout function that will fire the error callback
                    // if no successful position was retrieved before timeout expired.
                    timeoutID = this.#createTimeout(errorCallback, options.timeout, false, id)
                    this.#timers[id] = timeoutID
                }

                if (this.#isCapacitorPluginDefined()) {
                    // @ts-ignore
                    window.CapacitorPlugins.Geolocation.getCurrentPosition(options)
                        .then(successCallback)
                        .catch(errorCallback);
                } else {
                    // @ts-ignore
                    cordova.plugins.Geolocation.getCurrentPosition(options, successCallback, errorCallback);
                }
            })
        }
    }

    watchPosition(success: (result: Position) => void, error: (error: PluginError | GeolocationPositionError) => void, options: WatchPositionOptions): string | number {
        if (this.#shouldUseWebApi()) {
            // if we're not in a native mobile app, we call the good old bridge or web api 
            // (it's the same clobber)
            return navigator.geolocation.watchPosition(
                (pos) => success(this.#augmentPosition(pos, true)),
                error,
                options
            )
        }

        let watchId = uuidv4()
        let timeoutID: ReturnType<typeof setTimeout> | undefined
        let hasNative = false
        const successCallback = (res: Position | OSGLOCPosition) => {
            if (!hasNative && typeof (this.#timers[watchId]) == 'undefined') {
                // Timeout already happened, or native fired error callback for
                // this geo request.
                // Don't continue with success callback.
                return
            }

            if (this.#isLegacyPosition(res)) {
                res = this.#convertFromLegacy(res)
            }
            clearTimeout(this.#timers[watchId])

            this.#lastPosition = res
            success(res)
        }
        const errorCallback = (e: PluginError) => {
            if (typeof (timeoutID) !== 'undefined') {
                clearTimeout(timeoutID)
            }
            error(e)
        }
        const watchAddedCallback = (callbackId: string) => {
            this.#callbackIdsMap[watchId] = callbackId;
        }

        this.#hasNativeTimeoutHandling((nativeTimeout) => {
            hasNative = nativeTimeout;
            if (!hasNative && options.timeout !== Infinity) {
                // If the timeout value was not set to Infinity (default), then
                // set up a timeout function that will fire the error callback
                // if no successful position was retrieved before timeout expired.
                timeoutID = this.#createTimeout(errorCallback, options.timeout, true, watchId)
                this.#timers[watchId] = timeoutID
            }

            options.id = watchId

            if (this.#isCapacitorPluginDefined()) {
                // For the case of watch location, capacitor returns a callback id that should be stored on the wrapper to make sure watches are cleared properly
                // @ts-ignore
                window.CapacitorPlugins.Geolocation.watchPosition(options, (position: Position | OSGLOCPosition, err?: any) => {
                    if (err) {
                        errorCallback(err);
                    }
                    else if (position) {
                        successCallback(position)
                    }
                }).then(watchAddedCallback);
            } else {
                // @ts-ignore
                cordova.plugins.Geolocation.watchPosition(options, successCallback, errorCallback)
            }
        })

        return watchId;
    }

    /**
     * Tells whether the Location Button shows a button: AVAILABLE_SYSTEM on Android 17 and later,
     * AVAILABLE_COMPAT on older Android versions, and UNAVAILABLE on iOS, in a PWA, or when the
     * native code doesn't support the button.
     */
    getLocationButtonState(success: (state: LocationButtonStateValue) => void): void {
        const resolve = (result?: Partial<LocationButtonState>) => {
            if (result?.state === "system") success("AVAILABLE_SYSTEM")
            else if (result?.state === "compat") success("AVAILABLE_COMPAT")
            else success("UNAVAILABLE")
        }
        let plugin: { getLocationButtonState?: () => Promise<LocationButtonState> } | undefined
        if (this.#isCapacitorPluginDefined()) {
            // @ts-ignore
            plugin = window.CapacitorPlugins.Geolocation
        } else if (this.#isCordovaPluginDefined()) {
            // @ts-ignore
            plugin = cordova.plugins.Geolocation
        }
        // Older native code, for example after an OTA update, doesn't have the method.
        if (typeof plugin?.getLocationButtonState !== "function") {
            resolve()
            return
        }
        plugin.getLocationButtonState().then(resolve, () => resolve())
    }

    /**
    * Clears the specified heading watch.
    */
    clearWatch(options: ClearWatchOptions, success: () => void = () => { }, error: (error: PluginError | GeolocationPositionError) => void = () => { }): void {
        if (this.#shouldUseWebApi()) {
            // if we're not in a native mobile app, we call the good old bridge or web api 
            // @ts-ignore
            navigator.geolocation.clearWatch(options.id)
            success()
            return
        }

        clearTimeout(this.#timers[options.id])
        delete this.#timers[options.id]

        let optionsWithCorrectId = options;
        if (this.#callbackIdsMap[options.id]) {
            // Capacitor uses a different a callback id instead of the watch id generated here in the wrapper
            optionsWithCorrectId = { id: this.#callbackIdsMap[options.id] }
        }
        const successCallback = () => {
            delete this.#callbackIdsMap[options.id];
            success()
        }
        if (this.#isCapacitorPluginDefined()) {
            // @ts-ignore
            window.CapacitorPlugins.Geolocation.clearWatch(optionsWithCorrectId)
                .then(successCallback)
                .catch(error);
        } else {
            // @ts-ignore
            cordova.plugins.Geolocation.clearWatch(optionsWithCorrectId, successCallback, error);
        }
    }


    /**
     * Returns a timeout failure, closed over a specified timeout value and error callback.
     * @param onError the error callback
     * @param timeout timeout in ms
     * @param isWatch returns `true` if the caller of this function was the from the watch flow
     * @param id the watch ID
     * @returns the timeout's ID
     */
    #createTimeout(onError: (error: PluginError) => void, timeout: number | undefined, isWatch: boolean, id: string): ReturnType<typeof setTimeout> {

        let t = setTimeout(() => {
            if (isWatch === true) {
                this.clearWatch({ id })
            }
            onError({
                code: "OS-PLUG-GLOC-0010",
                message: "Could not obtain location in time. Try with a higher timeout."
            })
        }, timeout)
        return t
    }

    /**
     * 
     * @param lPosition the position in its' legacy 
     * @returns new Position instance
     */
    #convertFromLegacy(lPosition: OSGLOCPosition): Position {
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
            timestamp: lPosition.timestamp,
        }
    }

    /**
     * In previous versions of the plugin, the native side would return speed as `velocity`
     * From now on, it returns the same value under `speed`
     * @param position the position to verify
     * @returns true if the object contains the `velocity` property
     */
    #isLegacyPosition(position: Position | OSGLOCPosition): position is OSGLOCPosition {
        return (position as OSGLOCPosition).velocity !== undefined
    }

    /**
     * @returns true if should use web API, false otherwise
     */
    #shouldUseWebApi(): boolean {
        return !(this.#isCapacitorPluginDefined() || this.#isCordovaPluginDefined())
    }

    /**
     * Checks if @capacitor/geolocation plugin is defined
     * 
     * @returns true if geolocation capacitor plugin is available; false otherwise
     */
    #isCapacitorPluginDefined(): boolean {
        // @ts-ignore
        return (typeof (window) !== "undefined" && typeof (window.CapacitorPlugins) !== "undefined" && typeof (window.CapacitorPlugins.Geolocation) !== "undefined")
    }

    /**
     * Checks if Cordova Geolocation plugin is defined
     * 
     * @returns true if geolocation cordova plugin is available; false otherwise
     */
    #isCordovaPluginDefined(): boolean {
        // @ts-ignore
        return (typeof (cordova) !== "undefined" && typeof (cordova.plugins) !== "undefined" && typeof (cordova.plugins.Geolocation) !== "undefined")
    }

    /**
     * Checks whether the native Geolocation plugin supports built-in timeout handling.
     * Calls the success callback with `true` if supported, otherwise `false`.
     * 
     * @param success Callback receiving a boolean indicating if native timeout handling is available.
     */
    #hasNativeTimeoutHandling(success: (value: boolean) => void) {
        if (this.#isCapacitorPluginDefined()) {
            success(true)
            return
        }

        // @ts-ignore
        if (typeof cordova !== "undefined" && cordova.plugins && cordova.plugins.Geolocation && typeof cordova.plugins.Geolocation.hasNativeTimeoutHandling === "function") {
            // @ts-ignore
            cordova.plugins.Geolocation.hasNativeTimeoutHandling(success, () => success(false));
        } else {
            success(false);
        }
    }
}

export const OSGeolocationInstance = new OSGeolocation()

export type LocationButtonStateValue = "AVAILABLE_SYSTEM" | "AVAILABLE_COMPAT" | "UNAVAILABLE"

export type LocationButtonTextType =
    | "precise-location"
    | "use-precise-location"
    | "share-precise-location"
    | "near-my-precise-location"
    | "near-your-precise-location"
    | "none"

export interface LocationButtonProperties {
    textType?: LocationButtonTextType
    backgroundColor?: string
    textColor?: string
    iconColor?: string
    borderColor?: string
    cornerRadius?: number
    borderWidth?: number
    /** Maximum age (ms) of a cached position the button may reuse instead of fetching fresh. */
    maximumAge?: number
    /** Timeout (ms) for the underlying location fetch. */
    timeout?: number
    /** Whether to fall back to LocationManager if the primary provider fails. @default true */
    enableLocationFallback?: boolean
}

interface LocationButtonMount {
    containerId: string
    container: HTMLElement
    element: HTMLElement
    dispose: () => void
}

const locationButtonMounts = new Map<string, LocationButtonMount>()
// Handles by Container ID, oldest first. Navigating to the screen already shown renders a second
// copy of it with the same IDs, and the old copy is destroyed only after the new one mounts.
const locationButtonHandlesByContainerId = new Map<string, string[]>()

function locationButtonHandles(containerId: string): string[] {
    return locationButtonHandlesByContainerId.get(containerId) ?? []
}

// Prefers a container with this ID that has no button yet: the new screen's, while the old one is still shown.
function findLocationButtonContainer(containerId: string): HTMLElement | null {
    const taken = new Set(locationButtonHandles(containerId).map((handle) => locationButtonMounts.get(handle)?.container))
    const containers = Array.from(document.querySelectorAll<HTMLElement>(`[id="${CSS.escape(containerId)}"]`))
    return containers.find((container) => !taken.has(container)) ?? containers[0] ?? null
}

// Primary color of the app's design system, used when BackgroundColor is empty or isn't a valid
// CSS color. Resolved by the browser on the element: the background primary variables first
// (Mobile UI, then OutSystems UI), then the regular primary variables (Mobile UI, then
// OutSystems UI), then the default OutSystems primary.
const defaultBackgroundColor =
    "var(--token-bg-primary-base-default, var(--background-color-primary, " +
    "var(--token-semantics-primary-base, var(--color-primary, #105CEF))))"

function resolveBackgroundColor(value: unknown): string {
    const color = typeof value === "string" ? value.trim() : ""
    return color !== "" && CSS.supports("color", color) ? color : defaultBackgroundColor
}

const locationButtonStyles: ReadonlyArray<[
    keyof LocationButtonProperties,
    string,
    string,
]> = [
    ["backgroundColor", "background-color", ""],
    ["textColor", "color", ""],
    ["iconColor", "--os-location-button-icon-color", ""],
    ["borderColor", "border-color", ""],
    ["cornerRadius", "border-radius", "px"],
    ["borderWidth", "border-width", "px"],
]

// Properties that map to plugin-observed HTML attributes on <os-location-button>, rather than
// CSS (see locationButtonStyles above for those). `format` turns the property's own value type
// (string/number/boolean) into the attribute's string representation.
const locationButtonAttributes: ReadonlyArray<[
    keyof LocationButtonProperties,
    string,
    (value: NonNullable<unknown>) => string,
]> = [
    ["textType", "text-type", (value) => String(value)],
    ["maximumAge", "maximum-age", (value) => String(value)],
    ["timeout", "timeout", (value) => String(value)],
    ["enableLocationFallback", "enable-location-fallback", (value) => (value ? "true" : "false")],
]

function applyLocationButtonProperties(
    element: HTMLElement,
    properties: LocationButtonProperties,
): void {
    for (const [property, attribute, format] of locationButtonAttributes) {
        if (!Object.prototype.hasOwnProperty.call(properties, property)) continue
        const value = properties[property]
        if (value === undefined || value === null || value === "") {
            element.removeAttribute(attribute)
        } else {
            element.setAttribute(attribute, format(value))
        }
    }

    for (const [property, cssProperty, unit] of locationButtonStyles) {
        if (!Object.prototype.hasOwnProperty.call(properties, property)) continue
        if (property === "backgroundColor") {
            element.style.setProperty(cssProperty, resolveBackgroundColor(properties[property]))
            continue
        }
        const value = properties[property]
        if (value === undefined || value === null || value === "") {
            element.style.removeProperty(cssProperty)
        } else {
            element.style.setProperty(cssProperty, `${String(value)}${unit}`)
        }
    }
}

// The Geolocation plugin defines the element, hidden where the state is UNAVAILABLE. Where it is never
// defined (a PWA, or older native code) or not defined yet, the element shows nothing either.
function hideUndefinedLocationButtons(): void {
    if (document.querySelector("style[data-os-location-button-undefined]")) return
    const style = document.createElement("style")
    style.dataset.osLocationButtonUndefined = ""
    style.textContent = "os-location-button:not(:defined) { display: none !important; }"
    document.head.append(style)
}

export function mountLocationButton(
    containerId: string,
    properties: LocationButtonProperties,
    onGrant?: (granted: boolean) => void,
    onPosition?: (position: Position) => void,
    onError?: (reason: string, code?: string) => void,
): string {
    if (typeof document === "undefined" || typeof customElements === "undefined") {
        throw new Error("Location Button requires a browser document")
    }
    hideUndefinedLocationButtons()
    const container = findLocationButtonContainer(containerId)
    if (!container) {
        throw new Error(`Location Button container not found: ${containerId}`)
    }

    for (const existingHandle of locationButtonHandles(containerId)) {
        if (locationButtonMounts.get(existingHandle)?.container === container) destroyLocationButton(existingHandle)
    }

    const element = document.createElement("os-location-button")
    applyLocationButtonProperties(element, properties)

    const grantListener = (event: Event) => {
        const detail = (event as CustomEvent<{ granted?: unknown }>).detail
        if (typeof detail?.granted === "boolean") onGrant?.(detail.granted)
    }
    const isNestedPosition = (value: Position | OSGLOCPosition): value is Position =>
        "coords" in value && value.coords != null

    const positionListener = (event: Event) => {
        // Both plugins normalize to { timestamp, coords: {...} } before dispatching this
        // event, but a flat legacy payload (top-level latitude/longitude/accuracy, no coords)
        // is tolerated here too so an out-of-date native build degrades to nothing rather than
        // silently dropping the event.
        const detail = (event as CustomEvent<Position | OSGLOCPosition | undefined>).detail
        if (!detail) return
        const position: Position = isNestedPosition(detail)
            ? detail
            : {
                  timestamp: detail.timestamp,
                  coords: {
                      latitude: detail.latitude,
                      longitude: detail.longitude,
                      accuracy: detail.accuracy,
                      altitude: detail.altitude,
                      altitudeAccuracy: detail.altitudeAccuracy,
                      heading: detail.heading,
                      speed: detail.speed,
                  },
              }
        if (
            Number.isFinite(position.coords.latitude) &&
            Number.isFinite(position.coords.longitude) &&
            Number.isFinite(position.coords.accuracy) &&
            Number.isFinite(position.timestamp)
        ) {
            onPosition?.(position)
        }
    }
    const errorListener = (event: Event) => {
        const detail = (event as CustomEvent<{ reason?: unknown; code?: unknown }>).detail
        onError?.(
            typeof detail?.reason === "string" ? detail.reason : "Location Button failed",
            typeof detail?.code === "string" ? detail.code : undefined,
        )
    }

    element.addEventListener("location-grant", grantListener)
    element.addEventListener("location-position", positionListener)
    element.addEventListener("location-error", errorListener)
    container.replaceChildren(element)

    const handle = uuidv4()
    locationButtonHandlesByContainerId.set(containerId, [...locationButtonHandles(containerId), handle])
    locationButtonMounts.set(handle, {
        containerId,
        container,
        element,
        dispose: () => {
            element.removeEventListener("location-grant", grantListener)
            element.removeEventListener("location-position", positionListener)
            element.removeEventListener("location-error", errorListener)
            element.remove()
        },
    })
    return handle
}

export function updateLocationButton(
    handle: string,
    properties: LocationButtonProperties,
): void {
    const mount = locationButtonMounts.get(handle)
    if (!mount) throw new Error("Location Button handle is not mounted")
    if (!mount.container.isConnected) {
        const container = findLocationButtonContainer(mount.containerId)
        if (!container) {
            throw new Error(`Location Button container not found: ${mount.containerId}`)
        }
        mount.container = container
    }
    if (mount.element.parentElement !== mount.container) mount.container.replaceChildren(mount.element)
    applyLocationButtonProperties(mount.element, properties)
}

export function updateLocationButtonInContainer(
    containerId: string,
    properties: LocationButtonProperties,
): void {
    const handles = locationButtonHandles(containerId)
    const handle = handles[handles.length - 1]
    if (handle) updateLocationButton(handle, properties)
}

export function destroyLocationButton(handle: string): void {
    const mount = locationButtonMounts.get(handle)
    if (!mount) return
    locationButtonMounts.delete(handle)
    const handles = locationButtonHandles(mount.containerId).filter((other) => other !== handle)
    if (handles.length > 0) locationButtonHandlesByContainerId.set(mount.containerId, handles)
    else locationButtonHandlesByContainerId.delete(mount.containerId)
    mount.dispose()
}

export function destroyLocationButtonInContainer(containerId: string): void {
    const handle = locationButtonHandles(containerId)[0]
    if (handle) destroyLocationButton(handle)
}
