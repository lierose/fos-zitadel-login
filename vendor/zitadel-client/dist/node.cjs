"use strict";Object.defineProperty(exports, "__esModule", {value: true}); function _nullishCoalesce(lhs, rhsFn) { if (lhs != null) { return lhs; } else { return rhsFn(); } } function _optionalChain(ops) { let lastAccessLHS = undefined; let value = ops[0]; let i = 1; while (i < ops.length) { const op = ops[i]; const fn = ops[i + 1]; i += 2; if ((op === 'optionalAccess' || op === 'optionalCall') && value == null) { return undefined; } if (op === 'access' || op === 'optionalAccess') { lastAccessLHS = value; value = fn(value); } else if (op === 'call' || op === 'optionalCall') { value = fn((...args) => value.call(lastAccessLHS, ...args)); lastAccessLHS = undefined; } } return value; }

var _chunkRFOVJJ5Mcjs = require('./chunk-RFOVJJ5M.cjs');

// src/node.ts
var _crypto = require('crypto');


var _connectnode = require('@connectrpc/connect-node');





var _jose = require('jose');
function createServerTransport(token, opts) {
  return _connectnode.createGrpcTransport.call(void 0, {
    ...opts,
    interceptors: [
      ...opts.interceptors || [],
      _chunkRFOVJJ5Mcjs.NewAuthorizationBearerInterceptor.call(void 0, token)
    ]
  });
}
function toPKCS8(pem) {
  if (pem.includes("BEGIN PRIVATE KEY")) {
    return pem;
  }
  return _crypto.createPrivateKey.call(void 0, pem).export({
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
  return await new (0, _jose.SignJWT)({}).setProtectedHeader({ alg: "RS256" }).setIssuedAt().setExpirationTime(_nullishCoalesce(expirationTime, () => ( "1h"))).setIssuer(subject).setSubject(subject).setAudience(audience).sign(await _jose.importPKCS8.call(void 0, toPKCS8(key), "RS256"));
}
async function verifyJwt(token, keysEndpoint, options) {
  const headers = {};
  if (_optionalChain([options, 'optionalAccess', _ => _.instanceHost])) {
    headers["x-zitadel-instance-host"] = options.instanceHost;
  }
  if (_optionalChain([options, 'optionalAccess', _2 => _2.publicHost])) {
    headers["x-zitadel-public-host"] = options.publicHost;
  }
  const JWKS = _jose.createRemoteJWKSet.call(void 0, new URL(keysEndpoint), { headers });
  const { payload } = await _jose.jwtVerify.call(void 0, token, JWKS, {
    issuer: _optionalChain([options, 'optionalAccess', _3 => _3.issuer]),
    audience: _optionalChain([options, 'optionalAccess', _4 => _4.audience])
  });
  return payload;
}




exports.createServerTransport = createServerTransport; exports.newSystemToken = newSystemToken; exports.verifyJwt = verifyJwt;
//# sourceMappingURL=node.cjs.map