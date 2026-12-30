import { spawn } from "node:child_process";
import { once } from "node:events";
import { preview } from "astro";

process.env.CI = "true"; // Keep Astro's keyboard shortcuts from taking over the SSH prompt.
const server = await preview({
  server: { host: "127.0.0.1", port: 0, allowedHosts: [".serveousercontent.com"] },
});

console.log("Open the public HTTPS link below on your phone. Press Ctrl+C to stop.");
const tunnel = spawn("ssh", [
  "-T",
  "-o", "PubkeyAuthentication=no",
  "-o", "ExitOnForwardFailure=yes",
  "-o", "ServerAliveInterval=30",
  "-R", `80:127.0.0.1:${server.port}`,
  "serveo.net",
], { stdio: "inherit" });

let stopping = false;
const stop = () => {
  stopping = true;
  tunnel.kill();
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);

try {
  const [code] = await once(tunnel, "exit");
  if (!stopping) process.exitCode = code ?? 1;
} finally {
  await server.stop();
}
