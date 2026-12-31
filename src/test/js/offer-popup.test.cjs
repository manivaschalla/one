const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "../../main/webapp/offer-popup.js"), "utf8");

class Element {
  constructor() { this.listeners = {}; this.children = {}; this.hidden = false; this.value = ""; this.textContent = ""; }
  setAttribute() {}
  querySelector(selector) { return this.children[selector] ||= new Element(); }
  addEventListener(name, handler) { this.listeners[name] = handler; }
  fire(name, event = {}) { return this.listeners[name]?.(event); }
  contains(element) { return Object.values(this.children).includes(element); }
  focus() {}
  select() {}
}

function setup(storage = {}) {
  const document = new Element();
  let popup, tick, delay, copied;
  document.body = { appendChild(element) { popup = element; } };
  document.createElement = () => new Element();
  const window = {
    setInterval(fn, ms) { tick = fn; delay = ms; return 1; },
    clearInterval() { tick = undefined; }
  };
  const sessionStorage = { getItem: key => storage[key], setItem: (key, value) => { storage[key] = value; } };
  const navigator = { clipboard: { writeText: async value => { copied = value; } } };
  vm.runInNewContext(source, { document, window, sessionStorage, navigator });
  return { document, storage, get popup() { return popup; }, get tick() { return tick; },
    get delay() { return delay; }, get copied() { return copied; } };
}

test("shows and rotates offers every three seconds", () => {
  const app = setup();
  assert.equal(app.delay, 3000);
  assert.equal(app.popup.hidden, true);
  app.tick();
  assert.equal(app.popup.hidden, false);
  const code = app.popup.querySelector(".offer-code");
  assert.equal(code.value, "TECH40");
  app.tick();
  assert.equal(code.value, "TOTE30");
  app.tick();
  assert.equal(code.value, "HOME18");
  app.tick();
  assert.equal(code.value, "TECH40");
});

test("pauses while interacting and supports manual navigation and copying", async () => {
  const app = setup();
  app.tick();
  app.popup.fire("mouseenter");
  assert.equal(app.tick, undefined);
  app.popup.fire("mouseleave");
  assert.equal(typeof app.tick, "function");
  app.popup.fire("focusin");
  assert.equal(app.tick, undefined);
  app.popup.querySelector(".offer-next").fire("click");
  assert.equal(app.popup.querySelector(".offer-code").value, "TOTE30");
  await app.popup.querySelector(".offer-copy").fire("click");
  assert.equal(app.copied, "TOTE30");
  app.popup.fire("focusout", { relatedTarget: null });
  assert.equal(typeof app.tick, "function");
});

test("dismissal persists for the browser session", () => {
  const app = setup();
  app.tick();
  app.popup.querySelector(".offer-close").fire("click");
  assert.equal(app.popup.hidden, true);
  assert.equal(app.tick, undefined);
  const reloaded = setup(app.storage);
  assert.equal(reloaded.popup, undefined);
  assert.equal(reloaded.tick, undefined);
});

test("pauses when the document is hidden", () => {
  const app = setup();
  app.document.hidden = true;
  app.document.fire("visibilitychange");
  assert.equal(app.tick, undefined);
  app.document.hidden = false;
  app.document.fire("visibilitychange");
  assert.equal(typeof app.tick, "function");
});
