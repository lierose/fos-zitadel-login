import {
  NewAuthorizationBearerInterceptor
} from "./chunk-H5CIUTXZ.js";

// src/node.ts
import { createPrivateKey } from "crypto";
import {
  createGrpcTransport
} from "@connectrpc/connect-node";
import {
  createRemoteJWKSet,
  importPKCS8,
  jwtVerify,
  SignJWT
} from "jose";
function createServerTransport(token, opts) {
  return createGrpcTransport({
    ...opts,
    interceptors: [
      ...opts.interceptors || [],
      NewAuthorizationBearerInterceptor(token)
    ]
  });
}
function toPKCS8(pem) {
  if (pem.includes("BEGIN PRIVATE KEY")) {
    return pem;
  }
  return createPrivateKey(pem).export({
    type: "pkcs8",
    format: "pem"
  });
}
async function newSystemToken({
  audience,
  subject,
  key,
  expirationTime
}) {
  return await new SignJWT({}).setProtectedHeader({ alg: "RS256" }).setIssuedAt().setExpirationTime(expirationTime ?? "1h").setIssuer(subject).setSubject(subject).setAudience(audience).sign(await importPKCS8(toPKCS8(key), "RS256"));
}
async function verifyJwt(token, keysEndpoint, options) {
  const headers = {};
  if (options?.instanceHost) {
    headers["x-zitadel-instance-host"] = options.instanceHost;
  }
  if (options?.publicHost) {
    headers["x-zitadel-public-host"] = options.publicHost;
  }
  const JWKS = createRemoteJWKSet(new URL(keysEndpoint), { headers });
  const { payload } = await jwtVerify(token, JWKS, {
    issuer: options?.issuer,
    audience: options?.audience
  });
  return payload;
}
export {
  createServerTransport,
  newSystemToken,
  verifyJwt
};
//# sourceMappingURL=node.js.map