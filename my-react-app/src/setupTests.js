import "@testing-library/jest-dom";
import { TextDecoder, TextEncoder } from "util";

// React Router 7 expects these globals, which CRA's jsdom does not provide.
Object.assign(global, { TextEncoder, TextDecoder });
// jsdom has no layout, so ScrollRestoration's scroll call is a no-op here.
window.scrollTo = () => {};
