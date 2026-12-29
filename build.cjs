
const fs = require("fs");
const Babel = require("./babel.js");
let s = fs.readFileSync("page.canvas.tsx", "utf8");
s = s.replace(/import \{[^}]*\} from "grok\/canvas";/, "const { useState } = React;");
s = s.replace(/import type[^\n]*\n/, "");
s = s.replace("export default function App()", "function App()");
s = s.replace(/<Page [^>]*>/, "<div>");
s = s.replace("</Page>", "</div>");
const shim = `
const LIGHT = { bg: { base: "#ffffff" } };
const DARK = { bg: { base: "#111111" } };
const MODE = new URLSearchParams(location.search).get("dark") ? DARK : LIGHT;
function useGrokTheme() { return MODE; }
function Input(p) { return React.createElement("label", { style: { display: "block" } }, React.createElement("div", null, p.label), React.createElement("input", { value: p.value, placeholder: p.placeholder, onChange: (e) => p.onChange(e.target.value) })); }
function Button(p) { return React.createElement("button", { className: "kit", disabled: p.disabled, onClick: p.onClick }, p.label); }
`;
const out = Babel.transform(shim + "\n" + s + "\nReactDOM.createRoot(document.getElementById('root')).render(React.createElement(App));", { presets: ["typescript", ["react", { runtime: "classic" }]], filename: "p.tsx" }).code;
const html = fs.readFileSync("preview.html", "utf8").replace(/<script type="text\/babel"[\s\S]*?<\/script>/, "<script>" + out.replace(/<\/script/g, "<\\/script") + "</script>");
fs.writeFileSync("preview2.html", html);
console.log("ok", out.length);
