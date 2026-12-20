import * as _connectrpc_connect from '@connectrpc/connect';
import { GrpcTransportOptions } from '@connectrpc/connect-node';
import { JWTPayload } from 'jose';

/**
 * Create a server transport using grpc with the given token and configuration options.
 * @param token
 * @param opts
 */
declare function createServerTransport(token: string, opts: GrpcTransportOptions): _connectrpc_connect.Transport;
declare function newSystemToken({ audience, subject, key, expirationTime, }: {
    audience: string;
    subject: string;
    key: string;
    expirationTime?: number | string | Date;
}): Promise<string>;
/**
 * Verify a signed JWT with the given keys endpoint.
 * @param token
 * @param keysEndpoint
 * @param options
 */
declare function verifyJwt<T = JWTPayload>(token: string, keysEndpoint: string, options?: {
    issuer?: string;
    audience?: string;
    instanceHost?: string;
    publicHost?: string;
}): Promise<T & JWTPayload>;

export { createServerTransport, newSystemToken, verifyJwt };
