// What kind of device this is and which graphics level it gets

// the VR page on a standalone headset gets the phone-level budget (and its own graphics setting, Fast by default)
const QUESTVR = !!window.FLOW_VR && /OculusBrowser|Quest|Pico/i.test(navigator.userAgent), GFXKEY = window.FLOW_VR ? 'flow-gfx-vr' : 'flow-gfx';
const MOBILE = QUESTVR || matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
const GFX = localStorage.getItem(GFXKEY) || (QUESTVR ? 'low' : 'high'), HI = GFX === 'high';
const GFX_LITE = () => FXK < .6 || MOBILE;
