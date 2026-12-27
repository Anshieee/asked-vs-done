import net from "node:net";

const TIMEOUT_MS = 2000;

function parsePort(raw) {
  const s = String(raw ?? "").trim();
  if (!/^\d+$/.test(s)) return null;
  const n = Number(s);
  if (n < 1 || n > 65535) return null;
  return n;
}

export default {
  help: ["port:3000", "something on this computer is accepting connections on a TCP port"],
  look({ at }) {
    const port = parsePort(at);
    if (port === null) {
      return Promise.resolve({ ok: false, saw: `"${at}" is not a valid port number (expected 1-65535)` });
    }

    return new Promise((resolve) => {
      const socket = net.createConnection({ host: "127.0.0.1", port });
      let settled = false;
      const done = (result) => {
        if (settled) return;
        settled = true;
        socket.destroy();
        resolve(result);
      };

      socket.setTimeout(TIMEOUT_MS);
      socket.once("connect", () => done({ ok: true, saw: `port ${port} is open` }));
      socket.once("timeout", () => done({ ok: false, saw: `port ${port} timed out after ${TIMEOUT_MS}ms` }));
      socket.once("error", () => done({ ok: false, saw: `nothing is listening on port ${port}` }));
    });
  },
};
