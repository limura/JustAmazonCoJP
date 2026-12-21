const assert = require("node:assert/strict"), {spawn} = require("node:child_process");
const fs = require("node:fs"), os = require("node:os"), path = require("node:path");
process.chdir(path.join(__dirname, ".."));
const tempDirectory = fs.realpathSync(os.tmpdir());
const root = fs.mkdtempSync(path.join(tempDirectory, "just-amazon-test-"));
const extension = path.join(root, "extension");
fs.mkdirSync(extension);
for (const file of fs.readFileSync("makeZip.sh", "utf8").trim().split("\n").at(-1).trim().split(" ").slice(2)) {
  fs.mkdirSync(path.dirname(path.join(extension, file)), {recursive: true});
  fs.copyFileSync(file, path.join(extension, file));
}
const chromePath = process.env.JUST_AMAZON_CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const chrome = spawn(chromePath, [
  "--headless=new", "--remote-debugging-pipe", "--enable-unsafe-extension-debugging",
  "--no-first-run", "--disable-background-networking", "--disable-breakpad",
  "--user-data-dir=" + path.join(root, "profile"), "about:blank"
], {stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"], windowsHide: true});
const pending = new Map();
const network = new Map();
const chromeClosed = new Promise(resolve => chrome.once("close", resolve));
chrome.once("error", rejectPending);
chrome.once("close", () => rejectPending(new Error("Chrome closed before the test completed")));

function rejectPending(error) {
  for (const callback of pending.values()) callback.reject(error);
  pending.clear();
}
let nextId = 0, buffer = "";
chrome.stdio[4].setEncoding("utf8");
chrome.stdio[4].on("data", chunk => {
  buffer += chunk;
  let end;
  while ((end = buffer.indexOf("\0")) >= 0) {
    const msg = JSON.parse(buffer.slice(0, end));
    buffer = buffer.slice(end + 1);
    if (msg.id) {
      const callback = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) callback.reject(new Error(JSON.stringify(msg.error)));
      else callback.resolve(msg.result);
    }
    if (msg.method === "Network.requestWillBeSent" && msg.params.type === "Document") network.get(msg.sessionId)?.push(msg.params.request.url);
  }
});
function send(method, params = {}, sessionId) {
  return new Promise((resolve, reject) => {
    const id = ++nextId;
    pending.set(id, {resolve, reject});
    chrome.stdio[3].write(JSON.stringify({id, method, params, sessionId}) + "\0");
  });
}
async function evalIn(session, expression) {
  const {result, exceptionDetails} = await send("Runtime.evaluate", {expression, awaitPromise: true, returnByValue: true}, session);
  if (exceptionDetails) throw Error(result.description || JSON.stringify(exceptionDetails));
  return result.value;
}
async function openTab() {
  const {targetId} = await send("Target.createTarget", {url: "about:blank"});
  const {sessionId} = await send("Target.attachToTarget", {targetId, flatten: true});
  network.set(sessionId, []);
  await send("Network.enable", {}, sessionId);
  return sessionId;
}
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const timer = setTimeout(() => {console.error("Timed out"); chrome.kill(); process.exitCode = 1;}, 50000);
(async () => {
  console.log((await send("Browser.getVersion")).product);
  const {id} = await send("Extensions.loadUnpacked", {path: extension});
  const [a, b] = await Promise.all([openTab(), openTab()]);
  const base = "https://www.amazon.co.jp/s?k=";
  const filtered = "&rh=p_6%3AAN1VRQENFRJN5";
  let worker;
  for (let i = 0; i < 30 && !worker; i++) {
    worker = (await send("Target.getTargets")).targetInfos.find(t => t.type === "service_worker" && t.url.includes(id));
    if (!worker) await delay(100);
  }
  const {sessionId: sw} = await send("Target.attachToTarget", {targetId: worker.targetId, flatten: true});
  const navigate = (session, url) => send("Page.navigate", {url}, session);
  const findTab = term => evalIn(sw, "chrome.tabs.query({}).then(tabs => tabs.find(tab => tab.url?.includes(" + JSON.stringify("k=" + term) + ")))");
  const byTerm = async (term, expectedUrl) => {
    for (let i = 0; i < 60; i++) {
      const tab = await findTab(term);
      if (tab?.url && !tab.pendingUrl && tab.status === "complete" && (!expectedUrl || tab.url === expectedUrl)) return tab;
      await delay(100);
    }
    throw Error("Navigation did not complete for " + term);
  };
  await Promise.all([navigate(a, base + "notebook"), navigate(b, base + "pencil")]);
  const initialB = await byTerm("pencil");
  assert(network.get(b).includes(base + "pencil" + filtered));
  assert(initialB?.url.includes(filtered));
  await evalIn(sw, "chrome.tabs.get(" + initialB.id + ").then(toggleJustAmazon)");
  const toggled = await byTerm("pencil", base + "pencil");
  assert.equal(toggled.url, base + "pencil");
  await Promise.all([navigate(a, base + "eraser"), navigate(b, base + "ruler")]);
  assert.equal((await byTerm("eraser")).url, base + "eraser" + filtered);
  assert.equal((await byTerm("ruler")).url, base + "ruler");
  await Promise.all([navigate(a, base + "case&i=bazaar"), navigate(b, base + "bag&i=bazaar" + filtered)]);
  assert.equal((await byTerm("case")).url, base + "case&i=bazaar");
  assert.equal((await byTerm("bag")).url, base + "bag&i=bazaar" + filtered);
  assert.equal(await evalIn(sw, "chrome.action.isEnabled(" + initialB.id + ")"), false);
  await navigate(b, base + "paper");
  assert.equal((await byTerm("paper")).url, base + "paper");
  await evalIn(sw, "chrome.tabs.get(" + initialB.id + ").then(toggleJustAmazon)");
  await byTerm("paper", base + "paper" + filtered);
  console.log("PASS: independent seller filters, Haul exclusion, and return to direct-only mode");
})().catch(err => { console.error(err); process.exitCode = 1; }).finally(async () => {
  clearTimeout(timer);
  chrome.kill();
  chrome.stdio[3].destroy();
  chrome.stdio[4].destroy();
  await chromeClosed;
  if (path.dirname(root) === tempDirectory && path.basename(root).startsWith("just-amazon-test-")) {
    await fs.promises.rm(root, {recursive: true, force: true, maxRetries: 10});
  }
});
